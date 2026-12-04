using Microsoft.UI;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Windows.UI;

namespace SportsCounterWidget;

// Le panneau du widget : le panneau qui s'ouvre au clic (onglets Aujourd'hui,
// À venir, Mes équipes) et les tuiles du Tableau des widgets (un seul onglet,
// sans en-tête ni onglets). Les matchs sont des cartes « face-à-face » : le
// fond prend les couleurs des deux équipes, de grands logos de chaque côté,
// le score au centre.
internal sealed class PanelView
{
    private readonly string _element; // "" : panneau complet ; sinon « today », « upcoming », « teams » ou « f1 »
    private readonly Action<SnapshotGame> _open;
    private readonly Action<SnapshotGame> _togglePin;
    private readonly Action _openApp;

    private readonly Grid _root = new() { RowSpacing = 10, Padding = new Thickness(16, 14, 16, 14) };
    private readonly StackPanel _header = new() { Spacing = 1, Margin = new Thickness(0, 0, 44, 0) }; // la place de l'engrenage de WidBar
    private readonly StackPanel _tabs = new() { Orientation = Orientation.Horizontal, Spacing = 6 };
    private readonly StackPanel _content = new() { Spacing = 10 };
    private readonly Button _openButton = new() { HorizontalAlignment = HorizontalAlignment.Stretch };

    private Snapshot? _snap;
    private IReadOnlyList<SnapshotGame> _games = Array.Empty<SnapshotGame>();
    private string _filter = "";
    private string _pinned = "";
    private Texts _t = new(null);
    private string _tab = "today";

    public PanelView(string element, Action<SnapshotGame> open, Action<SnapshotGame> togglePin, Action openApp)
    {
        _element = element;
        _open = open;
        _togglePin = togglePin;
        _openApp = openApp;

        _root.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        _root.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        _root.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
        _root.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });

        var scroll = new ScrollViewer { Content = _content, VerticalScrollBarVisibility = ScrollBarVisibility.Auto, VerticalScrollMode = ScrollMode.Auto };
        Grid.SetRow(_header, 0);
        Grid.SetRow(_tabs, 1);
        Grid.SetRow(scroll, 2);
        Grid.SetRow(_openButton, 3);
        _root.Children.Add(_header);
        _root.Children.Add(_tabs);
        _root.Children.Add(scroll);
        _root.Children.Add(_openButton);

        if (!Full)
        {
            _tabs.Visibility = Visibility.Collapsed;
            _openButton.Visibility = Visibility.Collapsed;
            _root.Padding = new Thickness(12, 10, 12, 12);
        }

        _openButton.Click += (_, _) => _openApp();
        _root.ActualThemeChanged += (_, _) => Rebuild();
    }

    public FrameworkElement Root => _root;

    private bool Full => _element.Length == 0;

    private bool HasData => _snap is not null && !_snap.IsStale;

    /// <summary>Met à jour ce que montre le panneau (les matchs déjà filtrés pour cette copie).</summary>
    public void Refresh(Snapshot? snap, IReadOnlyList<SnapshotGame> games, string filter, string pinned, Texts t)
    {
        _snap = snap;
        _games = games;
        _filter = filter;
        _pinned = pinned;
        _t = t;
        Rebuild();
    }

    private void Rebuild()
    {
        try
        {
            RebuildCore();
        }
        catch (Exception ex)
        {
            // Une erreur s'affiche plutôt qu'un panneau vide : une capture suffit pour la corriger.
            System.Diagnostics.Trace.WriteLine($"[SportsCounter] Panneau : {ex}");
            _content.Children.Clear();
            _content.Children.Add(new TextBlock { Text = $"⚠ {ex.GetType().Name} : {ex.Message}", TextWrapping = TextWrapping.Wrap, Opacity = 0.8 });
        }
    }

    private void RebuildCore()
    {
        var dark = Ui.IsDark(_root);
        BuildHeader();
        if (Full)
        {
            BuildTabs(dark);
            _openButton.Content = _t.OpenApp;
            _openButton.Visibility = string.IsNullOrEmpty(_snap?.Exe) ? Visibility.Collapsed : Visibility.Visible;
        }

        _content.Children.Clear();
        if (!HasData)
        {
            Empty("📡", _snap is null ? _t.NoData : _t.Stale, _t.NoDataLong);
            return;
        }

        var tab = Full ? _tab : _element;
        if (tab == "today" && _snap!.Data.Goal is { } goal && DateTimeOffset.Now - goal.At < TimeSpan.FromMinutes(3))
        {
            _content.Children.Add(GoalBanner(goal));
        }

        switch (tab)
        {
            case "upcoming":
                BuildUpcoming(dark);
                break;
            case "teams":
                BuildTeams(dark);
                break;
            case "f1":
                BuildRaces(dark);
                break;
            default:
                BuildToday(dark);
                break;
        }
    }

    /* ---------- En-tête et onglets ---------- */

    private string ElementTitle => _element switch
    {
        "today" => _t.TabToday,
        "upcoming" => _t.TabUpcoming,
        "teams" => _t.TabTeams,
        "f1" => _t.En ? "Formula 1" : "Formule 1",
        _ => "Sports Counter",
    };

    private void BuildHeader()
    {
        _header.Children.Clear();
        var title = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 10 };
        title.Children.Add(Ui.Text(ElementTitle, 22, 700));
        var live = _games.Count(g => g.IsLive);
        if (Full && HasData && live > 0)
        {
            title.Children.Add(Ui.LivePill(_t.Live(live), 12));
        }

        _header.Children.Add(title);
        if (Full && HasData)
        {
            _header.Children.Add(Ui.Text(_t.Updated(_snap!.Data.Updated), 11, 400, 0.6));
        }
    }

    private void BuildTabs(bool dark)
    {
        _tabs.Children.Clear();
        foreach (var (id, label) in new[] { ("today", _t.TabToday), ("upcoming", _t.TabUpcoming), ("teams", _t.TabTeams) })
        {
            var on = _tab == id;
            var button = new Button
            {
                Content = Ui.Text(label, 12, 600, on ? 1 : 0.75),
                Padding = new Thickness(13, 5, 13, 6),
                CornerRadius = new CornerRadius(16),
                BorderThickness = new Thickness(1),
                BorderBrush = Ui.Brush(on ? Ui.Alpha(Ui.Accent, 0xAA) : Colors.Transparent),
                Background = Ui.Brush(on ? Ui.Alpha(Ui.Accent, dark ? (byte)0x50 : (byte)0x38) : Ui.CardFill(dark)),
            };
            var tab = id;
            button.Click += (_, _) =>
            {
                _tab = tab;
                Rebuild();
            };
            _tabs.Children.Add(button);
        }
    }

    /* ---------- Onglets ---------- */

    private static bool IsToday(SnapshotGame g) => g.Start is { } s && s.LocalDateTime.Date == DateTime.Today;

    private void BuildToday(bool dark)
    {
        var today = _games.Where(g => g.State != "pre" || IsToday(g)).ToList();
        if (today.Count == 0)
        {
            Empty("🏟️", _t.EmptyTodayTitle, _t.EmptyTodaySub);
            return;
        }

        Section(_t.SectionLive, today.Where(g => g.IsLive), dark);
        Section(_t.SectionLater, today.Where(g => g.State == "pre").OrderBy(g => g.Start), dark);
        Section(_t.SectionDone, today.Where(g => g.State == "post"), dark);
    }

    private void BuildUpcoming(bool dark)
    {
        // Tous les matchs pas encore commencés, ceux de ce soir compris, par jour.
        var upcoming = _games
            .Where(g => g.State == "pre")
            .OrderBy(g => g.Start ?? DateTimeOffset.MaxValue)
            .ToList();
        if (upcoming.Count == 0)
        {
            Empty("🗓️", _t.EmptyUpcomingTitle, _t.EmptyUpcomingSub);
            return;
        }

        foreach (var day in upcoming.GroupBy(g => g.Start?.LocalDateTime.Date))
        {
            _content.Children.Add(SectionTitle(day.Key is { } d ? _t.DayLabel(d) : _t.TabUpcoming));
            foreach (var g in day)
            {
                AddCard(g, dark);
            }
        }
    }

    private void BuildTeams(bool dark)
    {
        var teams = (_snap?.Data.Teams ?? new List<SnapshotFav>()).Where(t => Filters.Keep(t, _filter)).ToList();
        if (teams.Count == 0)
        {
            Empty("⭐", _t.EmptyTeamsTitle, _t.EmptyTeamsSub);
            return;
        }

        foreach (var t in teams)
        {
            _content.Children.Add(TeamCard(t, dark));
        }
    }

    private void BuildRaces(bool dark)
    {
        var races = _games.Where(g => !g.IsMatch && g.League == "f1").ToList();
        if (races.Count == 0)
        {
            Empty("🏎️", _t.EmptyF1Title, _t.EmptyF1Sub);
            return;
        }

        foreach (var g in races)
        {
            AddCard(g, dark);
        }
    }

    private void Section(string title, IEnumerable<SnapshotGame> games, bool dark)
    {
        var list = games.ToList();
        if (list.Count == 0)
        {
            return;
        }

        _content.Children.Add(SectionTitle(title));
        foreach (var g in list)
        {
            AddCard(g, dark);
        }
    }

    private static UIElement SectionTitle(string text)
    {
        var t = Ui.Text(text, 11, 700, 0.6);
        t.CharacterSpacing = 90;
        t.Margin = new Thickness(4, 6, 0, 0);
        return t;
    }

    private void AddCard(SnapshotGame g, bool dark)
    {
        try
        {
            _content.Children.Add(g.IsMatch ? MatchCard(g, dark) : EventCard(g, dark));
        }
        catch (Exception ex)
        {
            System.Diagnostics.Trace.WriteLine($"[SportsCounter] Carte {g.Id} : {ex.Message}");
        }
    }

    private void Empty(string emoji, string title, string sub)
    {
        var p = new StackPanel { Spacing = 6, HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 36, 0, 0) };
        p.Children.Add(Ui.Text(emoji, 40, 400, 1, null, true));
        p.Children.Add(Ui.Text(title, 16, 700, 1, null, true));
        p.Children.Add(new TextBlock
        {
            Text = sub,
            FontSize = 12,
            Opacity = 0.65,
            TextWrapping = TextWrapping.Wrap,
            TextAlignment = TextAlignment.Center,
            MaxWidth = 280,
        });
        _content.Children.Add(p);
    }

    /* ---------- Cartes ---------- */

    private UIElement MatchCard(SnapshotGame g, bool dark)
    {
        var away = g.Away!;
        var home = g.Home!;
        var live = g.IsLive;
        var pre = g.State == "pre";
        var done = g.State == "post";
        var starting = pre && g.Start is { } begun && begun <= DateTimeOffset.Now; // l'heure est passée, ESPN pas encore à jour
        var accent = Ui.Parse(g.Accent, Ui.Accent);

        var grid = new Grid { RowSpacing = 8, ColumnSpacing = 4 };
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        for (var i = 0; i < 4; i++)
        {
            grid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        }

        // Haut : la ligue (et l'étoile si c'est ton équipe, l'épingle), le statut à droite.
        var top = new Grid();
        top.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        top.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        var chip = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 6, VerticalAlignment = VerticalAlignment.Center };
        chip.Children.Add(Ui.Text(g.Chip.ToUpperInvariant(), 11, 700, 1, Ui.Brush(accent)));
        if (g.Favorite)
        {
            chip.Children.Add(Ui.Text("★", 12, 400, 1, Ui.Brush(Ui.Amber)));
        }

        chip.Children.Add(PinButton(g, dark));
        top.Children.Add(chip);
        FrameworkElement pill;
        if (live)
        {
            pill = Ui.LivePill(g.Status);
        }
        else if (starting)
        {
            pill = Ui.TextPill(_t.Starting, Ui.Amber, dark);
        }
        else if (pre)
        {
            var when = _t.Countdown(g.Start);
            pill = Ui.TextPill(when.Length > 0 ? when : g.Status, Ui.Accent, dark);
        }
        else
        {
            pill = Ui.TextPill(g.Status, Ui.Grey, dark);
        }

        Grid.SetColumn(pill, 1);
        top.Children.Add(pill);
        Grid.SetColumnSpan(top, 3);
        grid.Children.Add(top);

        // Milieu : les deux équipes, le score entre les deux.
        var awayBlock = TeamBlock(away, done && home.Winner);
        var homeBlock = TeamBlock(home, done && away.Winner);
        var center = Center(g, done, starting, dark);
        Grid.SetRow(awayBlock, 1);
        Grid.SetRow(center, 1);
        Grid.SetColumn(center, 1);
        Grid.SetRow(homeBlock, 1);
        Grid.SetColumn(homeBlock, 2);
        grid.Children.Add(awayBlock);
        grid.Children.Add(center);
        grid.Children.Add(homeBlock);

        // Dernier évènement du match (le dernier but), et où il en est.
        if (!pre && _snap?.Data.Goals.FirstOrDefault(x => x.Id == g.Id && x.League == g.League) is { } goal)
        {
            var ev = LastEvent(goal);
            Grid.SetRow(ev, 2);
            Grid.SetColumnSpan(ev, 3);
            grid.Children.Add(ev);
        }

        if (live && g.Progress is { } progress)
        {
            var bar = new ProgressBar
            {
                Minimum = 0,
                Maximum = 1,
                Value = Math.Clamp(progress, 0, 1),
                Foreground = Ui.Brush(Ui.Red),
                Background = Ui.Brush(Ui.Alpha(Colors.White, dark ? (byte)0x26 : (byte)0x30)),
                Margin = new Thickness(0, 2, 0, 0),
            };
            Grid.SetRow(bar, 3);
            Grid.SetColumnSpan(bar, 3);
            grid.Children.Add(bar);
        }

        var card = new Border
        {
            Child = grid,
            Padding = new Thickness(14, 12, 14, 14),
            CornerRadius = new CornerRadius(16),
            Background = Ui.Versus(Ui.Parse(away.Color, accent), Ui.Parse(home.Color, accent), dark),
            BorderThickness = new Thickness(live ? 1.5 : 1),
            BorderBrush = Ui.Brush(live ? Ui.Alpha(Ui.Red, 0xB0) : Ui.CardStroke(dark)),
        };
        return Ui.Clickable(card, () => _open(g));
    }

    /// <summary>L'épingle : un clic garde ce match dans la barre des tâches.</summary>
    private FrameworkElement PinButton(SnapshotGame g, bool dark)
    {
        var pinned = _pinned == g.Key;
        var button = new Button
        {
            Content = Ui.Text("📌", 11, 400, pinned ? 1 : 0.45),
            Padding = new Thickness(6, 1, 6, 2),
            MinWidth = 0,
            MinHeight = 0,
            BorderThickness = new Thickness(0),
            CornerRadius = new CornerRadius(10),
            Background = Ui.Brush(pinned ? Ui.Alpha(Ui.Accent, dark ? (byte)0x60 : (byte)0x48) : Colors.Transparent),
        };
        ToolTipService.SetToolTip(button, pinned ? _t.UnpinTip : _t.PinTip);
        button.Click += (_, _) => _togglePin(g);
        return button;
    }

    /// <summary>« 🚨 Zibanejad · 18:32 · 1re période », aux couleurs de l'équipe.</summary>
    private FrameworkElement LastEvent(SnapshotGoal goal)
    {
        var text = goal.When.Length > 0 ? $"🚨 {goal.ScorerShort} · {goal.When}" : $"🚨 {goal.ScorerShort}";
        var pill = Ui.Pill(Ui.Text(text, 12, 600, 1, Ui.Brush(Colors.White), maxWidth: 320), Ui.Alpha(Ui.Parse(goal.Team?.Color, Ui.Red), 0x88));
        pill.HorizontalAlignment = HorizontalAlignment.Center;
        return pill;
    }

    private static FrameworkElement TeamBlock(SnapshotTeam t, bool lost)
    {
        var p = new StackPanel { Spacing = 3, HorizontalAlignment = HorizontalAlignment.Center, Opacity = lost ? 0.5 : 1 };
        p.Children.Add(Ui.Logo(t, 46));
        p.Children.Add(Ui.Text(t.Abbr, 14, 700, 1, null, true));
        if (t.Name.Length > 0)
        {
            p.Children.Add(Ui.Text(t.Name, 11, 400, 0.65, null, true, 110));
        }

        if (t.Form.Length > 0)
        {
            p.Children.Add(Ui.FormDots(t.Form, 6));
        }

        return p;
    }

    private FrameworkElement Center(SnapshotGame g, bool done, bool starting, bool dark)
    {
        var p = new StackPanel { VerticalAlignment = VerticalAlignment.Center, HorizontalAlignment = HorizontalAlignment.Center, Spacing = 2, MinWidth = 90 };
        if (g.State == "pre")
        {
            p.Children.Add(Ui.Text(g.Start is { } s ? _t.Clock(s) : "—", 26, 700, 1, null, true));
            p.Children.Add(Ui.Text(starting ? "…" : "VS", 11, 700, 0.5, null, true));
            return p;
        }

        // Le score sur une plaque sombre : gros, gras, bien lisible sur les couleurs des équipes.
        var away = g.Away!;
        var home = g.Home!;
        var row = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 12, VerticalAlignment = VerticalAlignment.Center };
        var a = Ui.Text(away.Score, 50, 700, done && home.Winner ? 0.55 : 1);
        var dash = Ui.Text("–", 28, 400, 0.45);
        var h = Ui.Text(home.Score, 50, 700, done && away.Winner ? 0.55 : 1);
        a.VerticalAlignment = dash.VerticalAlignment = h.VerticalAlignment = VerticalAlignment.Center;
        row.Children.Add(a);
        row.Children.Add(dash);
        row.Children.Add(h);
        p.Children.Add(new Border
        {
            Child = row,
            CornerRadius = new CornerRadius(16),
            Padding = new Thickness(14, 0, 14, 3),
            HorizontalAlignment = HorizontalAlignment.Center,
            Background = Ui.Brush(dark ? Color.FromArgb(0x66, 0, 0, 0) : Color.FromArgb(0x1C, 0, 0, 0)),
        });
        return p;
    }

    private UIElement EventCard(SnapshotGame g, bool dark)
    {
        var accent = Ui.Parse(g.Accent, Ui.Accent);
        var stack = new StackPanel { Spacing = 8 };

        var top = new Grid();
        top.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        top.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        top.Children.Add(Ui.Text(g.Chip.ToUpperInvariant(), 11, 700, 1, Ui.Brush(accent)));
        FrameworkElement pill;
        if (g.IsLive)
        {
            pill = Ui.LivePill(g.Status);
        }
        else if (g.State == "pre")
        {
            var when = _t.Countdown(g.Start);
            pill = Ui.TextPill(when.Length > 0 ? when : g.Status, Ui.Accent, dark);
        }
        else
        {
            pill = Ui.TextPill(g.Status, Ui.Grey, dark);
        }

        Grid.SetColumn(pill, 1);
        top.Children.Add(pill);
        stack.Children.Add(top);

        stack.Children.Add(Ui.Text(string.IsNullOrEmpty(g.Title) ? g.Chip : g.Title, 19, 700));
        if (g.Session.Length > 0 && !g.Status.Contains(g.Session, StringComparison.OrdinalIgnoreCase))
        {
            stack.Children.Add(Ui.Text(g.Session, 12, 400, 0.65));
        }

        if (g.Results.Count > 0)
        {
            var list = new StackPanel { Spacing = 2, Margin = new Thickness(0, 2, 0, 0) };
            foreach (var r in g.Results)
            {
                list.Children.Add(ResultRow(r, dark));
            }

            stack.Children.Add(list);
        }
        else
        {
            foreach (var line in g.Top.Take(3))
            {
                stack.Children.Add(Ui.Text(line, 13, 600, 0.9));
            }
        }

        var card = new Border
        {
            Child = stack,
            Padding = new Thickness(14, 12, 14, 12),
            CornerRadius = new CornerRadius(16),
            Background = Ui.Versus(accent, accent, dark),
            BorderThickness = new Thickness(g.IsLive ? 1.5 : 1),
            BorderBrush = Ui.Brush(g.IsLive ? Ui.Alpha(Ui.Red, 0xB0) : Ui.CardStroke(dark)),
        };
        return Ui.Clickable(card, () => _open(g));
    }

    private static UIElement ResultRow(SnapshotRow r, bool dark)
    {
        var grid = new Grid { ColumnSpacing = 8, Padding = new Thickness(8, 4, 8, 4), CornerRadius = new CornerRadius(8) };
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(30) });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

        var medal = r.Pos switch { 1 => "🥇", 2 => "🥈", 3 => "🥉", _ => r.Pos.ToString() };
        var pos = Ui.Text(medal, r.Pos <= 3 ? 15 : 13, 700, r.Pos <= 3 ? 1 : 0.6);
        grid.Children.Add(pos);

        var name = Ui.Text((r.Fav ? "★ " : "") + r.Short, 14, r.Fav ? 700 : 600);
        Grid.SetColumn(name, 1);
        grid.Children.Add(name);

        var gap = Ui.Text(r.Gap, 12, 400, 0.7);
        gap.VerticalAlignment = VerticalAlignment.Center;
        Grid.SetColumn(gap, 2);
        grid.Children.Add(gap);

        if (r.Fav)
        {
            grid.Background = Ui.Brush(Ui.Alpha(Ui.Accent, dark ? (byte)0x34 : (byte)0x26));
        }

        return grid;
    }

    private UIElement TeamCard(SnapshotFav t, bool dark)
    {
        var color = Ui.Parse(t.Color, Ui.Accent);
        var grid = new Grid { ColumnSpacing = 12 };
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

        grid.Children.Add(Ui.Logo(t.Logo, t.Abbr, t.Color, 40));

        var names = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Spacing = 1 };
        names.Children.Add(Ui.Text(t.Name, 15, 700));
        var sub = t.Chip;
        var streak = Streak(t.Form);
        if (streak.Length > 0)
        {
            sub = sub.Length > 0 ? $"{sub} · {streak}" : streak;
        }

        names.Children.Add(Ui.Text(sub, 11, 400, 0.65));
        Grid.SetColumn(names, 1);
        grid.Children.Add(names);

        if (t.Form.Length > 0)
        {
            var form = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Spacing = 3 };
            form.Children.Add(Ui.FormDots(t.Form, 10));
            form.Children.Add(Ui.Text(_t.FormLabel, 10, 400, 0.55, null, true));
            Grid.SetColumn(form, 2);
            grid.Children.Add(form);
        }

        return new Border
        {
            Child = grid,
            Padding = new Thickness(14, 10, 14, 10),
            CornerRadius = new CornerRadius(16),
            Background = Ui.Versus(color, color, dark),
            BorderThickness = new Thickness(1),
            BorderBrush = Ui.Brush(Ui.CardStroke(dark)),
        };
    }

    /// <summary>Une série de 3 ou plus à la fin de la forme : « 🔥 3 victoires de suite ».</summary>
    private string Streak(string form)
    {
        if (form.Length < 3)
        {
            return "";
        }

        var last = form[^1];
        if (last != 'V' && last != 'D')
        {
            return "";
        }

        var n = 0;
        for (var i = form.Length - 1; i >= 0 && form[i] == last; i--)
        {
            n++;
        }

        return n >= 3 ? _t.Streak(last, n) : "";
    }

    /// <summary>Le dernier but : un bandeau aux couleurs de l'équipe, avec le buteur et les passes.</summary>
    private UIElement GoalBanner(SnapshotGoal g)
    {
        var c = Ui.Parse(g.Team?.Color, Ui.Red);
        var panel = new StackPanel { Spacing = 2, VerticalAlignment = VerticalAlignment.Center };
        panel.Children.Add(new TextBlock { Text = _t.GoalTitle(g), FontSize = 20, FontWeight = Microsoft.UI.Text.FontWeights.Bold, Foreground = Ui.Brush(Colors.White) });
        var sub = _t.GoalSub(g);
        if (sub.Length > 0)
        {
            panel.Children.Add(new TextBlock { Text = sub, FontSize = 14, Foreground = Ui.Brush(Colors.White), TextWrapping = TextWrapping.Wrap });
        }

        var line = g.Body.Length > 0 ? g.Body : g.ScoreLine;
        if (line.Length > 0)
        {
            panel.Children.Add(new TextBlock { Text = line, FontSize = 12, Opacity = 0.85, Foreground = Ui.Brush(Colors.White), TextWrapping = TextWrapping.Wrap });
        }

        var grid = new Grid { ColumnSpacing = 12 };
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        grid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        if (g.Team is not null)
        {
            grid.Children.Add(Ui.Logo(g.Team, 38));
        }

        Grid.SetColumn(panel, 1);
        grid.Children.Add(panel);
        return new Border
        {
            Child = grid,
            Padding = new Thickness(14, 10, 14, 10),
            CornerRadius = new CornerRadius(16),
            Background = Ui.Brush(Ui.Alpha(c, 0xF0)),
        };
    }
}
