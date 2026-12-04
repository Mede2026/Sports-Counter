using System.Text.Json;
using Microsoft.UI;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using WidBar.SDK;
using Windows.UI;

namespace SportsCounterWidget;

// Sports Counter dans la barre des tâches.
// - Aperçu : le match le plus important (en direct d'abord), logos et score ;
//   plusieurs matchs en direct défilent. Avant un match : le compte à rebours.
//   En course de F1 : ton pilote (ou le leader) et l'écart. Un but : « BUT !! ».
// - Panneau (clic) : onglets Aujourd'hui, À venir, Mes équipes (PanelView).
// - Tableau des widgets : des tuiles (aujourd'hui, à venir, équipes, F1).
// - Réglages : défilement, logos, seulement le direct, et ce que cette copie
//   suit (tout, une équipe ou une ligue).
public sealed class MainPlugin :
    WidgetPluginBase,
    IConfigurableWidgetPlugin,
    IWidgetFlyoutLifecycle,
    IWidgetTileLifecycle
{
    public override string Id => "com.mede2026.sportscounter";
    public override string Name => "Sports Counter";

    // Largeur de l'aperçu : calculée sur le contenu (voir WantedWidth), pour que
    // les logos ne soient jamais coupés.
    private int _previewWidth = 176;
    public override int PreviewLogicalWidth => _previewWidth;
    public override int FlyoutWidth => 400;
    public override int FlyoutHeight => 620;

    public override int TileHeight => Context?.BoardElement switch
    {
        "today" => 380,
        "upcoming" => 380,
        "teams" => 300,
        "f1" => 340,
        _ => 0, // la hauteur du panneau
    };

    private Settings _settings = new();
    private Snapshot? _snapshot;
    private DateTime _lastWrite = DateTime.MinValue;
    private Texts _t = new(null);
    private int _rotation;
    private int _lastMinute = -1;

    private Grid? _preview;
    private PanelView? _panel;
    private PanelView? _tile;

    private DispatcherTimer? _pollTimer;
    private DispatcherTimer? _rotateTimer;
    private bool _previewVisible = true;
    private bool _flyoutVisible;
    private bool _tileVisible;

    private sealed class Settings
    {
        public bool LiveOnly { get; set; } = true;
        public int RotateSeconds { get; set; } = 6;
        public bool ShowLogos { get; set; } = true;

        /// <summary>Ce que suit cette copie : « » (tout), « team:nhl:8 » ou « league:f1 ».</summary>
        public string Filter { get; set; } = "";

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
        _previewVisible = !context.IsBoardTile; // une tuile n'a pas d'aperçu
        LoadPin();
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
            RequestAttention();
        }

        return true;
    }

    private void RequestAttention()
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

    private bool HasData => _snapshot is not null && !_snapshot.IsStale;

    /// <summary>Les matchs de cette copie (selon ce qu'elle suit), dans l'ordre de l'app.</summary>
    private List<SnapshotGame> FilteredGames() =>
        HasData ? _snapshot!.Data.Games.Where(g => Filters.Keep(g, _settings.Filter)).ToList() : new();

    // Le match épinglé de cette copie (« nhl:401 »), gardé dans son dossier de données.
    private string _pinned = "";

    private string PinFile => Path.Combine(Context?.DataDirectory ?? Path.GetTempPath(), "pin.txt");

    private void LoadPin()
    {
        try
        {
            _pinned = File.Exists(PinFile) ? File.ReadAllText(PinFile).Trim() : "";
        }
        catch
        {
            _pinned = "";
        }
    }

    /// <summary>L'épingle d'une carte : épingle ce match dans la barre, ou la retire.</summary>
    private void TogglePin(SnapshotGame g)
    {
        _pinned = _pinned == g.Key ? "" : g.Key;
        try
        {
            File.WriteAllText(PinFile, _pinned);
        }
        catch (Exception ex)
        {
            System.Diagnostics.Trace.WriteLine($"[SportsCounter] Épingle : {ex.Message}");
        }

        _rotation = 0;
        RenderPreview();
        RefreshPanels();
    }

    /// <summary>Matchs de l'aperçu : le match épinglé, sinon ceux en direct (si on veut), sinon tous.</summary>
    private List<SnapshotGame> PreviewGames()
    {
        var games = FilteredGames();
        if (_pinned.Length > 0 && games.FirstOrDefault(g => g.Key == _pinned) is { } pinned)
        {
            return new List<SnapshotGame> { pinned };
        }

        var live = games.Where(g => g.IsLive).ToList();
        if (live.Count > 0 && _settings.LiveOnly)
        {
            return live;
        }

        return live.Concat(games.Where(g => !g.IsLive)).ToList();
    }

    private void Tick()
    {
        var changed = Reload();
        var minute = DateTime.Now.Minute;
        var minuteChanged = minute != _lastMinute; // le compte à rebours avance
        _lastMinute = minute;

        if (changed)
        {
            CheckAlerts();
        }

        if (changed || minuteChanged || (_snapshot is not null && _snapshot.IsStale))
        {
            RenderPreview();
            RefreshPanels();
        }
    }

    private void RefreshPanels()
    {
        var games = FilteredGames();
        _panel?.Refresh(_snapshot, games, _settings.Filter, _pinned, _t);
        _tile?.Refresh(_snapshot, games, _settings.Filter, _pinned, _t);
    }

    /* ---------- Aperçu ---------- */

    public override UIElement? CreatePreviewContent()
    {
        _preview = new Grid { Background = null, Padding = new Thickness(6, 0, 6, 0) };
        // Le texte suit le thème de la barre des tâches (blanc sur une barre
        // sombre, noir sur une claire), fixé ici pour ne jamais être invisible.
        _preview.ActualThemeChanged += (_, _) =>
        {
            _renderKey = "";
            RenderPreview();
        };
        _preview.Loaded += (_, _) =>
        {
            _renderKey = "";
            RenderPreview();
        };

        EnsurePollTimer();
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

    private void EnsurePollTimer()
    {
        if (_pollTimer is not null)
        {
            return;
        }

        _pollTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(2) };
        _pollTimer.Tick += (_, _) => Safe(Tick);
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
    private Brush PreviewForeground => Ui.Brush(
        _preview?.ActualTheme == ElementTheme.Light ? Color.FromArgb(255, 20, 20, 20) : Colors.White);

    private string _renderKey = "";

    private ElementTheme Theme => _preview?.ActualTheme ?? ElementTheme.Default;

    /// <summary>Vrai si ce qui doit s'afficher n'est plus ce qui s'affiche (et le retient).</summary>
    private bool Changed(string key)
    {
        if (key == _renderKey && _preview?.Children.Count > 0)
        {
            return false;
        }

        _renderKey = key;
        return true;
    }

    private void RenderPreviewCore()
    {
        if (_preview is null)
        {
            return;
        }

        var games = PreviewGames();
        FitWidth(games);
        if (_celebrating is { } alert)
        {
            if (!Changed($"A|{alert.Main}|{alert.Sub}"))
            {
                return; // déjà à l'écran : la minuterie fait clignoter la plaque, rien à redessiner
            }

            _preview.Children.Clear();
            _preview.Children.Add(CelebrationPreview(alert));
            return;
        }

        _alertPlate = null;
        if (games.Count == 0)
        {
            if (!Changed($"E|{HasData}|{_snapshot is null}|{Theme}"))
            {
                return;
            }

            _preview.Children.Clear();
            _preview.Children.Add(TwoLines(
                HasData ? _t.NoGames : "Sports Counter",
                HasData ? "" : (_snapshot is null ? _t.NoData : _t.Stale),
                live: false));
            return;
        }

        var index = _rotation % games.Count;
        var game = games[index];
        var (shownMain, shownSub) = PreviewTexts(game, index, games.Count);
        if (!Changed($"G|{shownMain}|{shownSub}|{game.IsLive}|{_settings.ShowLogos}|{_previewWidth}|{Theme}|{game.Away?.Logo}|{game.Home?.Logo}"))
        {
            return; // rien n'a changé : on ne redessine pas (les logos clignotaient à chaque dessin)
        }

        _preview.Children.Clear();
        _preview.Children.Add(PreviewGame(game, games.Count));
    }

    /* ---------- Alertes : BUT !!, fin de match ---------- */

    private const int AlertSeconds = 5;

    private sealed record Celebration(string Main, string Sub, SnapshotTeam? Team, Color Color);

    private Celebration? _celebrating;
    private DateTimeOffset _goalSeen = DateTimeOffset.MinValue;
    private DateTimeOffset _finalSeen = DateTimeOffset.MinValue;
    private DateTimeOffset _alertUntil;
    private DispatcherTimer? _alertTimer;
    private Border? _alertPlate;
    private bool _alertOn;

    private static bool Fresh(DateTimeOffset at) => DateTimeOffset.Now - at <= TimeSpan.FromSeconds(40);

    /// <summary>Cette copie suit-elle ce match ? (selon ce qu'elle suit : tout, une équipe, une ligue)</summary>
    private bool Followed(string id, string league) => FilteredGames().Any(g => g.Id == id && g.League == league);

    /// <summary>Un nouveau but ou une fin de match (envoyés par l'app) : l'aperçu s'affiche 5 s en couleur.</summary>
    private void CheckAlerts()
    {
        var data = _snapshot?.Data;
        Celebration? next = null;
        var at = DateTimeOffset.MinValue;

        if (data?.Goal is { } goal && goal.At > _goalSeen)
        {
            _goalSeen = goal.At;
            if (Fresh(goal.At) && Followed(goal.Id, goal.League))
            {
                next = GoalAlert(goal);
                at = goal.At;
            }
        }

        if (data?.Final is { } fin && fin.At > _finalSeen)
        {
            _finalSeen = fin.At;
            if (Fresh(fin.At) && fin.At >= at && Followed(fin.Id, fin.League))
            {
                next = FinalAlert(fin);
            }
        }

        if (next is not null && _preview is not null)
        {
            Celebrate(next);
        }
    }

    private Celebration GoalAlert(SnapshotGoal g)
    {
        var who = g.ScorerShort.Length > 0 ? g.ScorerShort : g.Team?.Abbr;
        var main = $"{(g.Hat ? "🎩 " + _t.HatTrick : "🚨 " + _t.Goal)} {who}";
        return new Celebration(main, g.ScoreLine, g.Team, Ui.Parse(g.Team?.Color, Ui.Red));
    }

    private Celebration FinalAlert(SnapshotFinal f)
    {
        var abbr = f.Team?.Abbr ?? "";
        return f.Result switch
        {
            "win" => new Celebration(_t.WinTitle(abbr), f.Body, f.Team, Ui.Green),
            "loss" => new Celebration(_t.LossTitle(abbr), f.Body, f.Team, Ui.Red),
            "draw" => new Celebration(_t.DrawTitle, f.Body, f.Team, Ui.Grey),
            _ => new Celebration(_t.FinalTitle, f.Body, f.Team, Ui.Parse(f.Team?.Color, Ui.Grey)),
        };
    }

    /// <summary>Affiche l'alerte 5 secondes en clignotant : la plaque de couleur alterne avec une plaque sombre.</summary>
    private void Celebrate(Celebration c)
    {
        _celebrating = c;
        _alertOn = true;
        _alertUntil = DateTimeOffset.Now.AddSeconds(AlertSeconds);
        _alertTimer?.Stop();
        _alertTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(450) };
        _alertTimer.Tick += (_, _) => Safe(AlertTick);
        _alertTimer.Start();
        System.Diagnostics.Trace.WriteLine($"[SportsCounter] Alerte {DateTimeOffset.Now:HH:mm:ss} : {c.Main}");
        RequestAttention(); // devant, dans une pile de widgets
        RenderPreview();
    }

    private void AlertTick()
    {
        if (DateTimeOffset.Now >= _alertUntil)
        {
            _alertTimer?.Stop();
            _celebrating = null;
            _alertPlate = null;
            System.Diagnostics.Trace.WriteLine($"[SportsCounter] Alerte finie {DateTimeOffset.Now:HH:mm:ss}");
            RenderPreview();
            return;
        }

        _alertOn = !_alertOn;
        ApplyAlertColor();
    }

    private void ApplyAlertColor()
    {
        if (_alertPlate is null || _celebrating is not { } c)
        {
            return;
        }

        // Allumée : la couleur de l'équipe. Éteinte : une plaque sombre (le texte blanc reste lisible).
        _alertPlate.Background = Ui.Brush(_alertOn ? Ui.Alpha(c.Color, 0xF0) : Color.FromArgb(0xC8, 18, 18, 18));
    }

    private int CelebrationWidth(Celebration c)
    {
        var text = Math.Max(c.Main.Length * 9.0, c.Sub.Length * 7.0);
        return Math.Min(MaxWidth, (int)Math.Ceiling(text) + LogoSize + RowSpacing + SidePadding);
    }

    private UIElement CelebrationPreview(Celebration c)
    {
        var row = new StackPanel
        {
            Orientation = Orientation.Horizontal,
            Spacing = RowSpacing,
            VerticalAlignment = VerticalAlignment.Center,
            HorizontalAlignment = HorizontalAlignment.Center,
        };
        if (_settings.ShowLogos && c.Team is not null)
        {
            row.Children.Add(Ui.Logo(c.Team, LogoSize));
        }

        var room = Math.Max(60, _previewWidth - (_settings.ShowLogos && c.Team is not null ? LogoSize + RowSpacing : 0) - SidePadding);
        row.Children.Add(TwoLines(c.Main, c.Sub, false, room, Ui.Brush(Colors.White), 15, 700));

        // La couleur est sur une plaque DANS l'aperçu : WidBar peut ignorer le fond de la racine.
        _alertPlate = new Border
        {
            Child = row,
            CornerRadius = new CornerRadius(8),
            HorizontalAlignment = HorizontalAlignment.Stretch,
            VerticalAlignment = VerticalAlignment.Stretch,
        };
        ApplyAlertColor();
        return _alertPlate;
    }

    /* ---------- Largeur de l'aperçu ---------- */

    private const int MinWidth = 204; // assez large pour « BUT !! » : l'aperçu ne change pas de taille pendant une alerte
    private const int MaxWidth = 300;
    private const int LogoSize = 20;
    private const int RowSpacing = 6;
    private const int SidePadding = 14;

    private bool LogosShown(SnapshotGame g) => g.IsMatch && _settings.ShowLogos;

    /// <summary>Les deux lignes de l'aperçu pour un match ou une course.</summary>
    private (string Main, string Sub) PreviewTexts(SnapshotGame g, int index, int count)
    {
        var counter = count > 1 && g.IsLive ? $"  ·  {index + 1}/{count}" : "";
        if (g.IsMatch)
        {
            if (g.State == "pre")
            {
                // Avant le match : le compte à rebours.
                // Avant le match : le compte à rebours ; l'heure passée et ESPN pas encore à jour : « Ça commence ».
                var when = _t.Countdown(g.Start);
                var starting = g.Start is { } begun && begun <= DateTimeOffset.Now;
                return ($"{g.Away!.Abbr} @ {g.Home!.Abbr}", starting ? _t.StartingShort : when.Length > 0 ? when : g.Status);
            }

            return ($"{g.Away!.Abbr} {g.Away.Score}–{g.Home!.Score} {g.Home.Abbr}", g.Status + counter);
        }

        // Course : ton pilote (sinon le leader), son écart, puis le tour.
        if (g.Results.Count > 0 && g.State != "pre")
        {
            var r = g.Results.FirstOrDefault(x => x.Fav) ?? g.Results[0];
            var sub = r.Gap.Length > 0 ? $"{r.Gap} · {g.Status}" : g.Status;
            return ($"🏁 P{r.Pos} {r.Short}", sub + counter);
        }

        var title = g.Top.Count > 0 && g.State != "pre" ? $"{g.Chip} · {g.Top[0]}" : (string.IsNullOrEmpty(g.Title) ? g.Chip : g.Title);
        if (g.State == "pre")
        {
            var when = _t.Countdown(g.Start);
            return (title, when.Length > 0 ? when : g.Status);
        }

        return (title, g.Status + counter);
    }

    /// <summary>La largeur qu'il faut au plus long de tes matchs (stable pendant le défilement).</summary>
    private int WantedWidth(List<SnapshotGame> games)
    {
        var width = BaseWidth(games);
        return _celebrating is { } alert ? Math.Max(width, CelebrationWidth(alert)) : width;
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
            var text = Math.Max(main.Length * (games[i].IsMatch ? 9.2 : 8.0), sub.Length * 6.2 + (games[i].IsLive ? 10 : 0));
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
            Spacing = RowSpacing,
            VerticalAlignment = VerticalAlignment.Center,
            HorizontalAlignment = HorizontalAlignment.Center,
        };

        var (main, sub) = PreviewTexts(g, _rotation % count, count);
        if (g.IsMatch)
        {
            if (_settings.ShowLogos)
            {
                row.Children.Add(Ui.Logo(g.Away!, LogoSize));
            }

            // Le score en plus gros et en gras : on le lit d'un coup d'œil.
            row.Children.Add(TwoLines(main, sub, g.IsLive, TextRoom(g), null, 16, 700));

            if (_settings.ShowLogos)
            {
                row.Children.Add(Ui.Logo(g.Home!, LogoSize));
            }
        }
        else
        {
            row.Children.Add(TwoLines(main, sub, g.IsLive, TextRoom(g)));
        }

        return row;
    }

    /// <summary>La place du texte : la largeur, moins les logos et les marges.</summary>
    private double TextRoom(SnapshotGame g) =>
        Math.Max(60, _previewWidth - (LogosShown(g) ? 2 * (LogoSize + RowSpacing) : 0) - SidePadding);

    /// <summary>Deux lignes : la principale en gras, le statut en petit (point rouge si en direct).</summary>
    private UIElement TwoLines(string main, string sub, bool live, double maxWidth = double.PositiveInfinity, Brush? foreground = null, double mainSize = 13, int mainWeight = 600)
    {
        var fg = foreground ?? PreviewForeground;
        var panel = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Spacing = 0 };
        panel.Children.Add(Ui.Text(main, mainSize, mainWeight, 1, fg, true, maxWidth));

        if (!string.IsNullOrEmpty(sub))
        {
            var line = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 4, HorizontalAlignment = HorizontalAlignment.Center };
            if (live)
            {
                line.Children.Add(Ui.Dot(Ui.Red, 6));
            }

            line.Children.Add(Ui.Text(sub, 11, 400, 0.75, fg, false, double.IsInfinity(maxWidth) ? maxWidth : maxWidth - (live ? 10 : 0)));
            panel.Children.Add(line);
        }

        return panel;
    }

    /* ---------- Panneau et tuiles ---------- */

    public override UIElement? CreateFlyoutContent()
    {
        _panel = new PanelView(string.Empty, OpenGame, TogglePin, OpenApp);
        _panel.Refresh(_snapshot, FilteredGames(), _settings.Filter, _pinned, _t);
        return _panel.Root;
    }

    /// <summary>Tuiles du Tableau des widgets : un élément de BoardElements.json par tuile.</summary>
    public override UIElement? CreateTileContent()
    {
        var element = Context?.BoardElement;
        if (Context?.IsBoardTile != true || string.IsNullOrEmpty(element))
        {
            return null; // la tuile par défaut montre le panneau
        }

        _tile = new PanelView(element, OpenGame, TogglePin, OpenApp);
        EnsurePollTimer();
        _tile.Refresh(_snapshot, FilteredGames(), _settings.Filter, _pinned, _t);
        return _tile.Root;
    }

    private void OpenApp() => _snapshot?.OpenApp();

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
        Safe(RefreshPanels);
        UpdatePolling();
    }

    public void OnFlyoutHidden()
    {
        _flyoutVisible = false;
        UpdatePolling();
    }

    public void OnTileShown()
    {
        _tileVisible = true;
        Safe(() => Reload());
        Safe(RefreshPanels);
        UpdatePolling();
    }

    public void OnTileHidden()
    {
        _tileVisible = false;
        UpdatePolling();
    }

    /// <summary>On ne relit le fichier que si quelqu'un peut voir le résultat.</summary>
    private void UpdatePolling()
    {
        if (_previewVisible || _flyoutVisible || _tileVisible)
        {
            EnsurePollTimer();
            _pollTimer!.Start();
        }
        else
        {
            _pollTimer?.Stop();
        }
    }

    /* ---------- Réglages ---------- */

    public UIElement? CreateSettingsContent(IWidgetSettingsContext context)
    {
        var draft = Settings.FromJson(context.SettingsJson);
        var panel = new StackPanel { Spacing = 16 };

        // Ce que suit cette copie : tout, une de tes équipes, ou une ligue.
        var items = new List<(string Key, string Label)> { ("", _t.FilterAll) };
        foreach (var team in _snapshot?.Data.Teams ?? new List<SnapshotFav>())
        {
            items.Add((Filters.TeamPrefix + team.Key, team.Chip.Length > 0 ? $"{team.Name} ({team.Chip})" : team.Name));
        }

        foreach (var league in (_snapshot?.Data.Games ?? new List<SnapshotGame>()).Where(g => g.League.Length > 0).GroupBy(g => g.League))
        {
            items.Add((Filters.LeaguePrefix + league.Key, league.First().Chip));
        }

        if (draft.Filter.Length > 0 && items.All(i => i.Key != draft.Filter))
        {
            items.Add((draft.Filter, draft.Filter));
        }

        var follow = new ComboBox { Header = _t.Follow, MinWidth = 260 };
        foreach (var (_, label) in items)
        {
            follow.Items.Add(label);
        }

        follow.SelectedIndex = Math.Max(0, items.FindIndex(i => i.Key == draft.Filter));
        follow.SelectionChanged += (_, _) =>
        {
            draft.Filter = items[Math.Max(0, follow.SelectedIndex)].Key;
            context.SaveSettings(draft.ToJson());
        };
        panel.Children.Add(follow);
        panel.Children.Add(new TextBlock { Text = _t.FilterNote, TextWrapping = TextWrapping.Wrap, Opacity = 0.7 });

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

        _renderKey = "";
        Safe(() =>
        {
            RenderPreview();
            RefreshPanels();
        });
    }

    /* ---------- Cycle de vie ---------- */

    private void OnPreviewVisibilityChanged(object? sender, bool isVisible) => Safe(() => SetPreviewUpdatesEnabled(isVisible));

    // Caché dans une pile : on ne relit plus rien (sauf si le panneau est ouvert).
    private void SetPreviewUpdatesEnabled(bool isVisible)
    {
        _previewVisible = isVisible && !(Context?.IsBoardTile ?? false);
        if (_previewVisible)
        {
            Tick();
            RenderPreview();
            _rotateTimer?.Start();
        }
        else
        {
            _rotateTimer?.Stop();
        }

        UpdatePolling();
    }

    public override ValueTask DisposeAsync()
    {
        if (Context is not null)
        {
            Context.PreviewVisibilityChanged -= OnPreviewVisibilityChanged;
        }

        _pollTimer?.Stop();
        _rotateTimer?.Stop();
        _alertTimer?.Stop();
        _alertTimer = null;
        _pollTimer = null;
        _rotateTimer = null;
        _preview = null;
        _panel = null;
        _tile = null;
        return ValueTask.CompletedTask;
    }
}
