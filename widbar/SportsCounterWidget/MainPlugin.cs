using System.Text.Json;
using Microsoft.UI;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Imaging;
using Microsoft.UI.Xaml.Shapes;
using WidBar.SDK;
using Windows.UI;

namespace SportsCounterWidget;

// Sports Counter dans la barre des tâches.
// - Aperçu : le match le plus important (en direct d'abord), logos et score ;
//   plusieurs matchs en direct défilent l'un après l'autre.
// - Panneau (clic) : tous les matchs que l'app montre ; un clic ouvre le match
//   dans Sports Counter.
// - Réglages : défilement, logos, seulement le direct.
public sealed class MainPlugin :
    WidgetPluginBase,
    IConfigurableWidgetPlugin,
    IWidgetFlyoutLifecycle
{
    public override string Id => "com.mede2026.sportscounter";
    public override string Name => "Sports Counter";
    // Largeur de l'aperçu : calculée sur le contenu (voir WantedWidth), pour que
    // les logos ne soient jamais coupés.
    private int _previewWidth = 176;
    public override int PreviewLogicalWidth => _previewWidth;
    public override int FlyoutWidth => 380;
    public override int FlyoutHeight => 520;

    private Settings _settings = new();
    private Snapshot? _snapshot;
    private DateTime _lastWrite = DateTime.MinValue;
    private Texts _t = new(null);
    private int _rotation;

    private Grid? _preview;
    private StackPanel? _list;
    private TextBlock? _flyoutTitle;
    private TextBlock? _flyoutSub;
    private Button? _openButton;

    private DispatcherTimer? _pollTimer;
    private DispatcherTimer? _rotateTimer;
    private bool _flyoutVisible;

    private sealed class Settings
    {
        public bool LiveOnly { get; set; } = true;
        public int RotateSeconds { get; set; } = 6;
        public bool ShowLogos { get; set; } = true;

        public static Settings FromJson(string? json)
        {
            try
            {
                return string.IsNullOrWhiteSpace(json)
                    ? new Settings()
                    : JsonSerializer.Deserialize<Settings>(json) ?? new Settings();
            }
            catch
            {
                return new Settings();
            }
        }

        public string ToJson() => JsonSerializer.Serialize(this);
    }

    public override async Task InitializeAsync(IWidgetContext context)
    {
        _settings = Settings.FromJson(context.SettingsJson);
        await base.InitializeAsync(context);
        context.PreviewVisibilityChanged += OnPreviewVisibilityChanged;
        Safe(() => Reload(force: true));
    }

    /* ---------- Données ---------- */

    /// <summary>Relit l'instantané s'il a changé. Vrai s'il y a du nouveau.</summary>
    private bool Reload(bool force = false)
    {
        var write = Snapshot.LastWrite();
        if (!force && write == _lastWrite)
        {
            return false;
        }

        _lastWrite = write;
        var before = _snapshot?.Data.Games.Count(g => g.IsLive) ?? 0;
        _snapshot = Snapshot.Load();
        _t = new Texts(_snapshot?.Data.Lang);

        // Un nouveau match en direct : le widget passe devant dans sa pile.
        var after = _snapshot?.Data.Games.Count(g => g.IsLive) ?? 0;
        if (after > before)
        {
            try
            {
                Context?.RequestAttention();
            }
            catch
            {
                // hors d'une pile : sans effet
            }
        }

        return true;
    }

    private bool HasData => _snapshot is not null && !_snapshot.IsStale;

    /// <summary>Matchs de l'aperçu : ceux en direct (si on veut), sinon tous, dans l'ordre de l'app.</summary>
    private List<SnapshotGame> PreviewGames()
    {
        if (!HasData)
        {
            return new();
        }

        var games = _snapshot!.Data.Games;
        var live = games.Where(g => g.IsLive).ToList();
        if (live.Count > 0 && _settings.LiveOnly)
        {
            return live;
        }

        return live.Concat(games.Where(g => !g.IsLive)).ToList();
    }

    private void Tick()
    {
        if (Reload())
        {
            CheckGoal();
            RenderPreview();
            if (_flyoutVisible)
            {
                RenderFlyout();
            }
        }
        else if (_snapshot is not null && _snapshot.IsStale)
        {
            RenderPreview(); // l'app a été fermée : on le dit
        }
    }

    /* ---------- Aperçu ---------- */

    public override UIElement? CreatePreviewContent()
    {
        _preview = new Grid { Background = null, Padding = new Thickness(6, 0, 6, 0) };
        // Le texte suit le thème de la barre des tâches (blanc sur une barre
        // sombre, noir sur une claire), fixé ici pour ne jamais être invisible.
        _preview.ActualThemeChanged += (_, _) => RenderPreview();
        _preview.Loaded += (_, _) => RenderPreview();

        _pollTimer?.Stop();
        _pollTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(2) };
        _pollTimer.Tick += (_, _) => Safe(Tick);

        _rotateTimer?.Stop();
        _rotateTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(Math.Clamp(_settings.RotateSeconds, 3, 60)) };
        _rotateTimer.Tick += (_, _) => Safe(() =>
        {
            _rotation++;
            RenderPreview();
        });

        Safe(() => SetPreviewUpdatesEnabled(Context?.IsPreviewVisible ?? true));
        RenderPreview();
        return _preview;
    }

    private void RenderPreview()
    {
        try
        {
            RenderPreviewCore();
        }
        catch (Exception ex)
        {
            // L'erreur s'affiche dans la barre : une capture suffit pour la corriger.
            System.Diagnostics.Trace.WriteLine($"[SportsCounter] Aperçu : {ex}");
            try
            {
                _preview?.Children.Clear();
                _preview?.Children.Add(TwoLines("⚠ Sports Counter", $"{ex.GetType().Name} : {ex.Message}", live: false));
            }
            catch
            {
                // rien de plus à faire
            }
        }
    }

    /// <summary>Une minuterie ou un évènement ne fait jamais planter le widget.</summary>
    private static void Safe(Action action)
    {
        try
        {
            action();
        }
        catch (Exception ex)
        {
            System.Diagnostics.Trace.WriteLine($"[SportsCounter] {ex}");
        }
    }

    /// <summary>Couleur du texte de l'aperçu, d'après le thème de la barre des tâches.</summary>
    private Brush PreviewForeground => new SolidColorBrush(
        _preview?.ActualTheme == ElementTheme.Light ? Color.FromArgb(255, 20, 20, 20) : Colors.White);

    private void RenderPreviewCore()
    {
        if (_preview is null)
        {
            return;
        }

        _preview.Children.Clear();
        var games = PreviewGames();
        FitWidth(games);
        if (_celebrating is { } goal)
        {
            _preview.Children.Add(GoalPreview(goal));
            return;
        }

        _preview.Background = null;
        if (games.Count == 0)
        {
            _preview.Children.Add(TwoLines(
                HasData ? _t.NoGames : "Sports Counter",
                HasData ? "" : (_snapshot is null ? _t.NoData : _t.Stale),
                live: false));
            return;
        }

        var game = games[_rotation % games.Count];
        _preview.Children.Add(PreviewGame(game, games.Count));
    }

    /* ---------- BUT !! ---------- */

    private const int GoalSeconds = 5;
    private SnapshotGoal? _celebrating;
    private DateTimeOffset _goalSeen = DateTimeOffset.MinValue;
    private DateTimeOffset _celebrateUntil;
    private DispatcherTimer? _flashTimer;
    private bool _flashOn;

    private static Color TeamColor(SnapshotGoal g) => ParseColor(g.Team?.Color, Color.FromArgb(255, 220, 38, 38));

    /// <summary>Un nouveau but (envoyé par l'app) : l'aperçu passe en « BUT !! » et clignote.</summary>
    private void CheckGoal()
    {
        var goal = _snapshot?.Data.Goal;
        if (goal is null || goal.At <= _goalSeen)
        {
            return;
        }

        _goalSeen = goal.At;
        if (DateTimeOffset.Now - goal.At > TimeSpan.FromSeconds(40))
        {
            return; // un vieux but (le widget vient de démarrer)
        }

        _celebrating = goal;
        _celebrateUntil = DateTimeOffset.Now.AddSeconds(GoalSeconds);
        _flashOn = true;
        _flashTimer?.Stop();
        _flashTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(450) };
        _flashTimer.Tick += (_, _) => Safe(FlashTick);
        _flashTimer.Start();
        try
        {
            Context?.RequestAttention(); // devant, dans une pile de widgets
        }
        catch
        {
            // hors d'une pile : sans effet
        }

        ApplyFlash();
    }

    private void FlashTick()
    {
        if (DateTimeOffset.Now >= _celebrateUntil)
        {
            _celebrating = null;
            _flashTimer?.Stop();
            RenderPreview();
            return;
        }

        _flashOn = !_flashOn;
        ApplyFlash();
    }

    private void ApplyFlash()
    {
        if (_preview is null || _celebrating is not { } goal)
        {
            return;
        }

        var c = TeamColor(goal);
        _preview.Background = _flashOn ? new SolidColorBrush(Color.FromArgb(0xE0, c.R, c.G, c.B)) : null;
    }

    private (string Main, string Sub) GoalTexts(SnapshotGoal g)
    {
        var main = $"{(g.Hat ? "🎩 " + _t.HatTrick : "🚨 " + _t.Goal)} {g.Team?.Abbr}";
        var who = string.IsNullOrEmpty(g.Scorer) ? "" : g.Scorer;
        var help = g.Assists.Count > 0 ? string.Join(", ", g.Assists) : (string.IsNullOrEmpty(who) ? "" : _t.Unassisted);
        var sub = who.Length > 0 && help.Length > 0 ? $"{who} · {help}" : who + help;
        return (main, sub);
    }

    /// <summary>Dans la barre : « 🚨 BUT !! Caufield » et le nouveau score.</summary>
    private (string Main, string Sub) GoalBarTexts(SnapshotGoal g)
    {
        var who = g.ScorerShort.Length > 0 ? g.ScorerShort : g.Team?.Abbr;
        var main = $"{(g.Hat ? "🎩 " + _t.HatTrick : "🚨 " + _t.Goal)} {who}";
        return (main, g.ScoreLine);
    }

    private int GoalWidth(SnapshotGoal g)
    {
        var (main, sub) = GoalBarTexts(g);
        var text = Math.Max(main.Length * 8.2, sub.Length * 6.4);
        return Math.Min(MaxWidth, (int)Math.Ceiling(text) + LogoSize + RowSpacing + SidePadding);
    }

    private UIElement GoalPreview(SnapshotGoal g)
    {
        var (main, sub) = GoalBarTexts(g);
        var row = new StackPanel
        {
            Orientation = Orientation.Horizontal,
            Spacing = RowSpacing,
            VerticalAlignment = VerticalAlignment.Center,
            HorizontalAlignment = HorizontalAlignment.Center,
        };
        if (_settings.ShowLogos && g.Team is not null)
        {
            row.Children.Add(Logo(g.Team, LogoSize));
        }

        var room = Math.Max(60, _previewWidth - (_settings.ShowLogos ? LogoSize + RowSpacing : 0) - SidePadding);
        row.Children.Add(TwoLines(main, sub, false, room, new SolidColorBrush(Colors.White)));
        return row;
    }

    private const int MinWidth = 150;
    private const int MaxWidth = 300;
    private const int LogoSize = 20;
    private const int RowSpacing = 6;
    private const int SidePadding = 14;

    private bool LogosShown(SnapshotGame g) => g.IsMatch && _settings.ShowLogos;

    private static (string Main, string Sub) PreviewTexts(SnapshotGame g, int index, int count)
    {
        if (g.IsMatch)
        {
            var main = g.State == "pre"
                ? $"{g.Away!.Abbr} @ {g.Home!.Abbr}"
                : $"{g.Away!.Abbr} {g.Away.Score}–{g.Home!.Score} {g.Home.Abbr}";
            return (main, g.Status + (count > 1 && g.IsLive ? $"  ·  {index + 1}/{count}" : ""));
        }

        var title = g.Top.Count > 0 && g.State != "pre" ? $"{g.Chip} · {g.Top[0]}" : (string.IsNullOrEmpty(g.Title) ? g.Chip : g.Title);
        return (title, g.Status);
    }

    /// <summary>La largeur qu'il faut au plus long de tes matchs (stable pendant le défilement).</summary>
    private int WantedWidth(List<SnapshotGame> games)
    {
        var width = BaseWidth(games);
        return _celebrating is { } goal ? Math.Max(width, GoalWidth(goal)) : width;
    }

    private int BaseWidth(List<SnapshotGame> games)
    {
        if (games.Count == 0)
        {
            return 176;
        }

        var wanted = MinWidth;
        for (var i = 0; i < games.Count; i++)
        {
            var (main, sub) = PreviewTexts(games[i], i, games.Count);
            var text = Math.Max(main.Length * 7.6, sub.Length * 6.2 + (games[i].IsLive ? 10 : 0));
            var logos = LogosShown(games[i]) ? 2 * (LogoSize + RowSpacing) : 0;
            wanted = Math.Max(wanted, (int)Math.Ceiling(text) + logos + SidePadding);
        }

        return Math.Min(wanted, MaxWidth);
    }

    private void FitWidth(List<SnapshotGame> games)
    {
        var wanted = WantedWidth(games);
        if (Math.Abs(wanted - _previewWidth) <= 2)
        {
            return;
        }

        _previewWidth = wanted;
        try
        {
            Context?.RequestPreviewRefresh(); // WidBar refait de la place
        }
        catch
        {
            // pas encore placé : la largeur est lue après l'initialisation
        }
    }

    private UIElement PreviewGame(SnapshotGame g, int count)
    {
        var row = new StackPanel
        {
            Orientation = Orientation.Horizontal,
            Spacing = 6,
            VerticalAlignment = VerticalAlignment.Center,
            HorizontalAlignment = HorizontalAlignment.Center,
        };

        if (g.IsMatch)
        {
            if (_settings.ShowLogos)
            {
                row.Children.Add(Logo(g.Away!, 20));
            }

            var (score, status) = PreviewTexts(g, _rotation % count, count);
            row.Children.Add(TwoLines(score, status, g.IsLive, TextRoom(g)));

            if (_settings.ShowLogos)
            {
                row.Children.Add(Logo(g.Home!, 20));
            }
        }
        else
        {
            var (title, status) = PreviewTexts(g, _rotation % count, count);
            row.Children.Add(TwoLines(title, status, g.IsLive, TextRoom(g)));
        }

        return row;
    }

    /// <summary>Deux lignes : la principale en gras, le statut en petit (point rouge si en direct).</summary>
    /// <summary>La place du texte : la largeur, moins les logos et les marges.</summary>
    private double TextRoom(SnapshotGame g) =>
        Math.Max(60, _previewWidth - (LogosShown(g) ? 2 * (LogoSize + RowSpacing) : 0) - SidePadding);

    private UIElement TwoLines(string main, string sub, bool live, double maxWidth = double.PositiveInfinity, Brush? foreground = null)
    {
        var fg = foreground ?? PreviewForeground;
        var panel = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Spacing = 0 };
        panel.Children.Add(new TextBlock
        {
            Text = main,
            MaxWidth = maxWidth,
            Foreground = fg,
            FontSize = 13,
            FontWeight = FontWeights.SemiBold,
            TextTrimming = TextTrimming.CharacterEllipsis,
            MaxLines = 1,
            HorizontalAlignment = HorizontalAlignment.Center,
        });

        if (!string.IsNullOrEmpty(sub))
        {
            var line = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 4, HorizontalAlignment = HorizontalAlignment.Center };
            if (live)
            {
                line.Children.Add(new Ellipse
                {
                    Width = 6,
                    Height = 6,
                    Fill = new SolidColorBrush(Color.FromArgb(255, 239, 68, 68)),
                    VerticalAlignment = VerticalAlignment.Center,
                });
            }

            line.Children.Add(new TextBlock
            {
                Text = sub,
                MaxWidth = double.IsInfinity(maxWidth) ? maxWidth : maxWidth - (live ? 10 : 0),
                Foreground = fg,
                FontSize = 11,
                Opacity = 0.75,
                TextTrimming = TextTrimming.CharacterEllipsis,
                MaxLines = 1,
            });
            panel.Children.Add(line);
        }

        return panel;
    }

    /// <summary>Logo d'équipe, ou pastille de couleur avec son sigle quand il n'y en a pas.</summary>
    private static FrameworkElement Logo(SnapshotTeam team, double size)
    {
        if (Uri.TryCreate(team.Logo, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps)
        {
            return new Image
            {
                Width = size,
                Height = size,
                VerticalAlignment = VerticalAlignment.Center,
                Source = new BitmapImage(uri) { DecodePixelWidth = (int)(size * 2) },
            };
        }

        var badge = new Grid
        {
            Width = size,
            Height = size,
            CornerRadius = new CornerRadius(size / 2),
            Background = new SolidColorBrush(ParseColor(team.Color, Color.FromArgb(255, 90, 100, 120))),
            VerticalAlignment = VerticalAlignment.Center,
        };
        badge.Children.Add(new TextBlock
        {
            Text = team.Abbr.Length > 3 ? team.Abbr[..3] : team.Abbr,
            FontSize = size * 0.34,
            FontWeight = FontWeights.Bold,
            Foreground = new SolidColorBrush(Colors.White),
            HorizontalAlignment = HorizontalAlignment.Center,
            VerticalAlignment = VerticalAlignment.Center,
        });
        return badge;
    }

    private static Color ParseColor(string? hex, Color fallback)
    {
        var s = (hex ?? "").TrimStart('#');
        if (s.Length == 6 && uint.TryParse(s, System.Globalization.NumberStyles.HexNumber, null, out var v))
        {
            return Color.FromArgb(255, (byte)(v >> 16), (byte)(v >> 8), (byte)v);
        }

        return fallback;
    }

    /* ---------- Panneau ---------- */

    public override UIElement? CreateFlyoutContent()
    {
        var root = new Grid { Padding = new Thickness(16, 14, 16, 14), RowSpacing = 10 };
        root.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        root.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
        root.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });

        var head = new StackPanel { Spacing = 0 };
        _flyoutTitle = new TextBlock { FontSize = 18, FontWeight = FontWeights.SemiBold };
        _flyoutSub = new TextBlock { FontSize = 12, Opacity = 0.65 };
        head.Children.Add(_flyoutTitle);
        head.Children.Add(_flyoutSub);
        root.Children.Add(head);

        _list = new StackPanel { Spacing = 6 };
        var scroll = new ScrollViewer { Content = _list, VerticalScrollBarVisibility = ScrollBarVisibility.Auto };
        Grid.SetRow(scroll, 1);
        root.Children.Add(scroll);

        _openButton = new Button { HorizontalAlignment = HorizontalAlignment.Stretch };
        _openButton.Click += (_, _) => _snapshot?.OpenApp();
        Grid.SetRow(_openButton, 2);
        root.Children.Add(_openButton);

        RenderFlyout();
        return root;
    }

    private void RenderFlyout()
    {
        try
        {
            RenderFlyoutCore();
        }
        catch (Exception ex)
        {
            System.Diagnostics.Debug.WriteLine($"Panneau : {ex}");
            _list?.Children.Add(new TextBlock { Text = ex.Message, TextWrapping = TextWrapping.Wrap, Opacity = 0.7 });
        }
    }

    private void RenderFlyoutCore()
    {
        if (_list is null || _flyoutTitle is null || _flyoutSub is null || _openButton is null)
        {
            return;
        }

        _openButton.Content = _t.OpenApp;
        _openButton.Visibility = string.IsNullOrEmpty(_snapshot?.Exe) ? Visibility.Collapsed : Visibility.Visible;
        _list.Children.Clear();

        if (!HasData)
        {
            _flyoutTitle.Text = "Sports Counter";
            _flyoutSub.Text = _snapshot is null ? "" : _t.Stale;
            _list.Children.Add(new TextBlock { Text = _t.NoDataLong, TextWrapping = TextWrapping.Wrap, Opacity = 0.8, Margin = new Thickness(0, 12, 0, 0) });
            return;
        }

        var data = _snapshot!.Data;
        var live = data.Games.Count(g => g.IsLive);
        _flyoutTitle.Text = live > 0 ? $"Sports Counter · {_t.Live(live)}" : "Sports Counter";
        _flyoutSub.Text = _t.Updated(data.Updated);

        if (data.Goal is { } goal && DateTimeOffset.Now - goal.At < TimeSpan.FromMinutes(3))
        {
            _list.Children.Add(GoalBanner(goal));
        }

        if (data.Games.Count == 0)
        {
            _list.Children.Add(new TextBlock { Text = _t.NoGamesLong, Opacity = 0.8, Margin = new Thickness(0, 12, 0, 0) });
            return;
        }

        foreach (var g in data.Games)
        {
            try
            {
                _list.Children.Add(GameRow(g));
            }
            catch (Exception ex)
            {
                System.Diagnostics.Debug.WriteLine($"Match {g.Id} : {ex.Message}");
            }
        }
    }

    private UIElement GoalBanner(SnapshotGoal g)
    {
        var (main, sub) = GoalTexts(g);
        var c = TeamColor(g);
        var panel = new StackPanel { Spacing = 2 };
        panel.Children.Add(new TextBlock { Text = main, FontSize = 20, FontWeight = FontWeights.Bold, Foreground = new SolidColorBrush(Colors.White) });
        if (!string.IsNullOrEmpty(sub))
        {
            panel.Children.Add(new TextBlock { Text = sub, FontSize = 14, Foreground = new SolidColorBrush(Colors.White), TextWrapping = TextWrapping.Wrap });
        }

        var line = string.IsNullOrEmpty(g.Body) ? g.ScoreLine : g.Body;
        if (!string.IsNullOrEmpty(line))
        {
            panel.Children.Add(new TextBlock { Text = line, FontSize = 12, Opacity = 0.85, Foreground = new SolidColorBrush(Colors.White), TextWrapping = TextWrapping.Wrap });
        }

        var grid = new Grid { ColumnSpacing = 12 };
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        if (g.Team is not null)
        {
            grid.Children.Add(Logo(g.Team, 34));
        }

        Grid.SetColumn(panel, 1);
        grid.Children.Add(panel);
        return new Border
        {
            Child = grid,
            Padding = new Thickness(14, 10, 14, 10),
            CornerRadius = new CornerRadius(10),
            Background = new SolidColorBrush(Color.FromArgb(0xF0, c.R, c.G, c.B)),
        };
    }

    private UIElement GameRow(SnapshotGame g)
    {
        var grid = new Grid { ColumnSpacing = 10, RowSpacing = 4 };
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        grid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        grid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });

        // Ligne du haut : ligue, statut.
        var chip = new TextBlock
        {
            Text = g.Chip.ToUpperInvariant(),
            FontSize = 11,
            FontWeight = FontWeights.Bold,
            Foreground = new SolidColorBrush(ParseColor(g.Accent, Color.FromArgb(255, 74, 163, 255))),
        };
        grid.Children.Add(chip);

        var status = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 5, HorizontalAlignment = HorizontalAlignment.Right };
        if (g.IsLive)
        {
            status.Children.Add(new Ellipse { Width = 7, Height = 7, Fill = new SolidColorBrush(Color.FromArgb(255, 239, 68, 68)), VerticalAlignment = VerticalAlignment.Center });
        }

        status.Children.Add(new TextBlock { Text = g.Status, FontSize = 12, Opacity = g.IsLive ? 1 : 0.7, TextTrimming = TextTrimming.CharacterEllipsis, MaxWidth = 220 });
        Grid.SetColumn(status, 1);
        grid.Children.Add(status);

        // Corps : deux équipes avec leur pointage, ou le titre et le podium.
        var body = new StackPanel { Spacing = 3 };
        if (g.IsMatch)
        {
            body.Children.Add(TeamLine(g.Away!, g.State != "pre", g.State == "post" && g.Home!.Winner));
            body.Children.Add(TeamLine(g.Home!, g.State != "pre", g.State == "post" && g.Away!.Winner));
        }
        else
        {
            body.Children.Add(new TextBlock { Text = string.IsNullOrEmpty(g.Title) ? g.Chip : g.Title, FontSize = 14, FontWeight = FontWeights.SemiBold, TextTrimming = TextTrimming.CharacterEllipsis });
            if (g.Top.Count > 0)
            {
                body.Children.Add(new TextBlock { Text = string.Join("   ", g.Top.Take(3)), FontSize = 12, Opacity = 0.8, TextTrimming = TextTrimming.CharacterEllipsis });
            }
        }

        Grid.SetRow(body, 1);
        Grid.SetColumnSpan(body, 2);
        grid.Children.Add(body);

        var button = new Button
        {
            Content = grid,
            HorizontalAlignment = HorizontalAlignment.Stretch,
            HorizontalContentAlignment = HorizontalAlignment.Stretch,
            Padding = new Thickness(12, 9, 12, 9),
            CornerRadius = new CornerRadius(8),
        };
        if (g.Favorite)
        {
            button.BorderBrush = new SolidColorBrush(ParseColor(g.Accent, Colors.Gray));
        }

        button.Click += (_, _) => OpenGame(g);
        return button;
    }

    private static UIElement TeamLine(SnapshotTeam t, bool showScore, bool lost)
    {
        var grid = new Grid { ColumnSpacing = 8, Opacity = lost ? 0.5 : 1 };
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

        grid.Children.Add(Logo(t, 22));
        var name = new TextBlock
        {
            Text = string.IsNullOrEmpty(t.Name) ? t.Abbr : $"{t.Abbr}  {t.Name}",
            FontSize = 14,
            FontWeight = FontWeights.SemiBold,
            VerticalAlignment = VerticalAlignment.Center,
            TextTrimming = TextTrimming.CharacterEllipsis,
        };
        Grid.SetColumn(name, 1);
        grid.Children.Add(name);

        var score = new TextBlock
        {
            Text = showScore ? t.Score : "",
            FontSize = 17,
            FontWeight = FontWeights.Bold,
            VerticalAlignment = VerticalAlignment.Center,
        };
        Grid.SetColumn(score, 2);
        grid.Children.Add(score);
        return grid;
    }

    /// <summary>Ouvre le match dans la fenêtre Match de l'app ; sans l'app, la page d'ESPN.</summary>
    private void OpenGame(SnapshotGame g)
    {
        if (_snapshot?.OpenApp(g) == true)
        {
            return;
        }

        if (Uri.TryCreate(g.Link, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps)
        {
            _ = Windows.System.Launcher.LaunchUriAsync(uri);
        }
    }

    public void OnFlyoutShown()
    {
        _flyoutVisible = true;
        Safe(() => Reload());
        RenderFlyout();
        _pollTimer?.Start();
    }

    public void OnFlyoutHidden()
    {
        _flyoutVisible = false;
        if (Context?.IsPreviewVisible == false)
        {
            _pollTimer?.Stop();
        }
    }

    /* ---------- Réglages ---------- */

    public UIElement? CreateSettingsContent(IWidgetSettingsContext context)
    {
        var draft = Settings.FromJson(context.SettingsJson);
        var panel = new StackPanel { Spacing = 16 };

        var liveOnly = new ToggleSwitch { Header = _t.LiveOnly, IsOn = draft.LiveOnly };
        liveOnly.Toggled += (_, _) =>
        {
            draft.LiveOnly = liveOnly.IsOn;
            context.SaveSettings(draft.ToJson());
        };
        panel.Children.Add(liveOnly);

        var logos = new ToggleSwitch { Header = _t.ShowLogos, IsOn = draft.ShowLogos };
        logos.Toggled += (_, _) =>
        {
            draft.ShowLogos = logos.IsOn;
            context.SaveSettings(draft.ToJson());
        };
        panel.Children.Add(logos);

        var choices = new[] { 4, 6, 10, 15 };
        var rotate = new ComboBox { Header = _t.Rotate, MinWidth = 200 };
        foreach (var s in choices)
        {
            rotate.Items.Add(_t.Seconds(s));
        }

        rotate.SelectedIndex = Math.Max(0, Array.IndexOf(choices, draft.RotateSeconds));
        rotate.SelectionChanged += (_, _) =>
        {
            draft.RotateSeconds = choices[Math.Max(0, rotate.SelectedIndex)];
            context.SaveSettings(draft.ToJson());
        };
        panel.Children.Add(rotate);

        panel.Children.Add(new TextBlock { Text = _t.SettingsNote, TextWrapping = TextWrapping.Wrap, Opacity = 0.7 });
        return panel;
    }

    public override void OnSettingsDraftChanged(string settingsJson)
    {
        _settings = Settings.FromJson(settingsJson);
        if (_rotateTimer is not null)
        {
            _rotateTimer.Interval = TimeSpan.FromSeconds(Math.Clamp(_settings.RotateSeconds, 3, 60));
        }

        RenderPreview();
    }

    /* ---------- Cycle de vie ---------- */

    private void OnPreviewVisibilityChanged(object? sender, bool isVisible) => Safe(() => SetPreviewUpdatesEnabled(isVisible));

    // Caché dans une pile : on ne relit plus rien (sauf si le panneau est ouvert).
    private void SetPreviewUpdatesEnabled(bool isVisible)
    {
        if (isVisible)
        {
            Tick();
            RenderPreview();
            _pollTimer?.Start();
            _rotateTimer?.Start();
        }
        else
        {
            _rotateTimer?.Stop();
            if (!_flyoutVisible)
            {
                _pollTimer?.Stop();
            }
        }
    }

    public override ValueTask DisposeAsync()
    {
        if (Context is not null)
        {
            Context.PreviewVisibilityChanged -= OnPreviewVisibilityChanged;
        }

        _pollTimer?.Stop();
        _rotateTimer?.Stop();
        _flashTimer?.Stop();
        _flashTimer = null;
        _pollTimer = null;
        _rotateTimer = null;
        _preview = null;
        _list = null;
        return ValueTask.CompletedTask;
    }
}
