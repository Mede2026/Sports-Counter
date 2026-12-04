using System.Diagnostics;
using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace SportsCounterWidget;

// Ce que l'app Sports Counter montre en ce moment, tel qu'elle l'écrit dans
// %LOCALAPPDATA%\SportsCounter\widbar.json à chaque rafraîchissement.
// Le widget ne parle jamais à ESPN lui-même : il affiche les mêmes matchs que
// l'app, avec ses équipes favorites, dans sa langue.

public sealed class SnapshotTeam
{
    [JsonPropertyName("id")] public string Id { get; set; } = "";
    /// <summary>Les 5 derniers résultats : « VDVVN » (V victoire, D défaite, N nul).</summary>
    [JsonPropertyName("form")] public string Form { get; set; } = "";
    [JsonPropertyName("abbr")] public string Abbr { get; set; } = "";
    [JsonPropertyName("name")] public string Name { get; set; } = "";
    [JsonPropertyName("score")] public string Score { get; set; } = "";
    [JsonPropertyName("logo")] public string Logo { get; set; } = "";
    [JsonPropertyName("color")] public string Color { get; set; } = "";
    [JsonPropertyName("winner")] public bool Winner { get; set; }
}

/// <summary>Une ligne du classement d'une course.</summary>
public sealed class SnapshotRow
{
    [JsonPropertyName("pos")] public int Pos { get; set; }
    [JsonPropertyName("name")] public string Name { get; set; } = "";
    [JsonPropertyName("short")] public string Short { get; set; } = "";
    [JsonPropertyName("gap")] public string Gap { get; set; } = "";
    [JsonPropertyName("fav")] public bool Fav { get; set; }
}

/// <summary>Une de tes équipes favorites.</summary>
public sealed class SnapshotFav
{
    [JsonPropertyName("key")] public string Key { get; set; } = "";
    [JsonPropertyName("league")] public string League { get; set; } = "";
    [JsonPropertyName("chip")] public string Chip { get; set; } = "";
    [JsonPropertyName("name")] public string Name { get; set; } = "";
    [JsonPropertyName("abbr")] public string Abbr { get; set; } = "";
    [JsonPropertyName("logo")] public string Logo { get; set; } = "";
    [JsonPropertyName("color")] public string Color { get; set; } = "";
    [JsonPropertyName("form")] public string Form { get; set; } = "";
}

public sealed class SnapshotGame
{
    /// <summary>Où en est le match en direct, de 0 à 1 (null si on ne sait pas).</summary>
    [JsonPropertyName("progress")] public double? Progress { get; set; }

    /// <summary>« nhl:401 » : ligue et match, pour l'épingle.</summary>
    public string Key => $"{League}:{Id}";

    [JsonPropertyName("start")] public DateTimeOffset? Start { get; set; }
    [JsonPropertyName("session")] public string Session { get; set; } = "";
    [JsonPropertyName("results")] public List<SnapshotRow> Results { get; set; } = new();

    [JsonPropertyName("id")] public string Id { get; set; } = "";
    [JsonPropertyName("league")] public string League { get; set; } = "";
    [JsonPropertyName("chip")] public string Chip { get; set; } = "";
    [JsonPropertyName("accent")] public string Accent { get; set; } = "";
    [JsonPropertyName("kind")] public string Kind { get; set; } = "match";
    [JsonPropertyName("state")] public string State { get; set; } = "pre";
    [JsonPropertyName("status")] public string Status { get; set; } = "";
    [JsonPropertyName("title")] public string Title { get; set; } = "";
    [JsonPropertyName("top")] public List<string> Top { get; set; } = new();
    [JsonPropertyName("link")] public string Link { get; set; } = "";
    [JsonPropertyName("fav")] public bool Favorite { get; set; }
    [JsonPropertyName("away")] public SnapshotTeam? Away { get; set; }
    [JsonPropertyName("home")] public SnapshotTeam? Home { get; set; }

    public bool IsLive => State == "in";
    public bool IsMatch => Kind == "match" && Away is not null && Home is not null;
}

public sealed class SnapshotGoal
{
    [JsonPropertyName("id")] public string Id { get; set; } = "";
    [JsonPropertyName("league")] public string League { get; set; } = "";
    [JsonPropertyName("team")] public SnapshotTeam? Team { get; set; }
    [JsonPropertyName("scorer")] public string Scorer { get; set; } = "";
    [JsonPropertyName("assists")] public List<string> Assists { get; set; } = new();
    [JsonPropertyName("hat")] public bool Hat { get; set; }
    [JsonPropertyName("mine")] public bool Mine { get; set; }
    [JsonPropertyName("away")] public SnapshotTeam? Away { get; set; }
    [JsonPropertyName("home")] public SnapshotTeam? Home { get; set; }
    [JsonPropertyName("body")] public string Body { get; set; } = "";
    [JsonPropertyName("when")] public string When { get; set; } = "";
    [JsonPropertyName("at")] public DateTimeOffset At { get; set; }

    /// <summary>« TOR 2 – 3 MTL » : le nouveau score.</summary>
    public string ScoreLine => Away is null || Home is null ? "" : $"{Away.Abbr} {Away.Score} – {Home.Score} {Home.Abbr}";

    /// <summary>Le nom de famille du buteur (la place manque dans la barre).</summary>
    public string ScorerShort
    {
        get
        {
            var parts = Scorer.Split(' ', StringSplitOptions.RemoveEmptyEntries);
            return parts.Length == 0 ? "" : parts[^1];
        }
    }
}

/// <summary>La fin d'un match : « 🏆 MTL gagne », « ❌ MTL perd ».</summary>
public sealed class SnapshotFinal
{
    [JsonPropertyName("id")] public string Id { get; set; } = "";
    [JsonPropertyName("league")] public string League { get; set; } = "";
    /// <summary>« win », « loss », « draw » (ton équipe) ou « neutral » (aucune de tes équipes).</summary>
    [JsonPropertyName("result")] public string Result { get; set; } = "neutral";
    [JsonPropertyName("team")] public SnapshotTeam? Team { get; set; }
    [JsonPropertyName("body")] public string Body { get; set; } = "";
    [JsonPropertyName("status")] public string Status { get; set; } = "";
    [JsonPropertyName("at")] public DateTimeOffset At { get; set; }
}

public sealed class SnapshotData
{
    [JsonPropertyName("updated")] public DateTimeOffset Updated { get; set; }
    [JsonPropertyName("lang")] public string Lang { get; set; } = "fr";
    [JsonPropertyName("games")] public List<SnapshotGame> Games { get; set; } = new();
    [JsonPropertyName("goal")] public SnapshotGoal? Goal { get; set; }
    [JsonPropertyName("goals")] public List<SnapshotGoal> Goals { get; set; } = new();
    [JsonPropertyName("final")] public SnapshotFinal? Final { get; set; }
    [JsonPropertyName("teams")] public List<SnapshotFav> Teams { get; set; } = new();
}

/// <summary>Le filtre d'une copie du widget : tout, une équipe, ou une ligue.</summary>
public static class Filters
{
    public const string TeamPrefix = "team:";
    public const string LeaguePrefix = "league:";

    public static bool Keep(SnapshotGame g, string filter)
    {
        if (string.IsNullOrEmpty(filter))
        {
            return true;
        }

        if (filter.StartsWith(LeaguePrefix, StringComparison.Ordinal))
        {
            return g.League == filter[LeaguePrefix.Length..];
        }

        if (filter.StartsWith(TeamPrefix, StringComparison.Ordinal))
        {
            var key = filter[TeamPrefix.Length..]; // « nhl:8 »
            var cut = key.IndexOf(':');
            if (cut < 0 || !g.IsMatch)
            {
                return false;
            }

            var (league, id) = (key[..cut], key[(cut + 1)..]);
            return g.League == league && (g.Away!.Id == id || g.Home!.Id == id);
        }

        return true;
    }

    public static bool Keep(SnapshotFav t, string filter) =>
        string.IsNullOrEmpty(filter)
        || (filter.StartsWith(TeamPrefix, StringComparison.Ordinal) && t.Key == filter[TeamPrefix.Length..])
        || (filter.StartsWith(LeaguePrefix, StringComparison.Ordinal) && t.League == filter[LeaguePrefix.Length..]);
}

public sealed class Snapshot
{
    [JsonPropertyName("exe")] public string Exe { get; set; } = "";
    [JsonPropertyName("data")] public SnapshotData Data { get; set; } = new();

    /// <summary>Plus vieux que ça : l'app n'est sans doute plus ouverte.</summary>
    public static readonly TimeSpan StaleAfter = TimeSpan.FromMinutes(15);

    public static string FilePath { get; } = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "SportsCounter", "widbar.json");

    public bool IsStale => DateTimeOffset.Now - Data.Updated > StaleAfter;

    /// <summary>Lit le fichier, ou null s'il manque ou est illisible.</summary>
    public static Snapshot? Load()
    {
        try
        {
            if (!File.Exists(FilePath))
            {
                return null;
            }

            // L'app remplace le fichier d'un coup : on le lit en partage.
            using var stream = new FileStream(FilePath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
            return JsonSerializer.Deserialize<Snapshot>(stream);
        }
        catch (Exception ex)
        {
            Debug.WriteLine($"Instantané illisible : {ex.Message}");
            return null;
        }
    }

    public static DateTime LastWrite()
    {
        try
        {
            return File.Exists(FilePath) ? File.GetLastWriteTimeUtc(FilePath) : DateTime.MinValue;
        }
        catch
        {
            return DateTime.MinValue;
        }
    }

    /// <summary>Ouvre l'app (ou la ramène, elle ne s'ouvre jamais en double), sur un match si on en donne un.</summary>
    public bool OpenApp(SnapshotGame? game = null)
    {
        if (string.IsNullOrEmpty(Exe) || !File.Exists(Exe))
        {
            return false;
        }

        try
        {
            var info = new ProcessStartInfo(Exe) { UseShellExecute = false };
            if (game is not null && !string.IsNullOrEmpty(game.League) && !string.IsNullOrEmpty(game.Id))
            {
                info.ArgumentList.Add("--match");
                info.ArgumentList.Add(game.League);
                info.ArgumentList.Add(game.Id);
            }

            Process.Start(info);
            return true;
        }
        catch (Exception ex)
        {
            Debug.WriteLine($"Impossible d'ouvrir Sports Counter : {ex.Message}");
            return false;
        }
    }
}

/// <summary>Les quelques textes du widget, en français ou en anglais (comme l'app).</summary>
public sealed class Texts
{
    public bool En { get; }

    public Texts(string? lang)
    {
        En = lang is null
            ? !CultureInfo.CurrentUICulture.TwoLetterISOLanguageName.Equals("fr", StringComparison.OrdinalIgnoreCase)
            : lang == "en";
    }

    private System.Globalization.CultureInfo Culture => En ? new System.Globalization.CultureInfo("en-US") : new System.Globalization.CultureInfo("fr-CA");

    public string TabToday => En ? "Today" : "Aujourd'hui";
    public string TabUpcoming => En ? "Upcoming" : "À venir";
    public string TabTeams => En ? "My teams" : "Mes équipes";
    public string SectionLive => En ? "LIVE NOW" : "EN DIRECT";
    public string SectionLater => En ? "LATER TODAY" : "PLUS TARD AUJOURD'HUI";
    public string SectionDone => En ? "FINISHED" : "TERMINÉS";
    public string EmptyTodayTitle => En ? "Nothing today" : "Rien aujourd'hui";
    public string EmptyTodaySub => En ? "Your next games are in the Upcoming tab." : "Tes prochains matchs sont dans l'onglet À venir.";
    public string EmptyUpcomingTitle => En ? "No upcoming games" : "Aucun match à venir";
    public string EmptyUpcomingSub => En ? "Pick teams in the Sports Counter app." : "Choisis des équipes dans l'app Sports Counter.";
    public string EmptyTeamsTitle => En ? "No favorite teams" : "Aucune équipe favorite";
    public string EmptyTeamsSub => En ? "Check teams in the Sports Counter settings." : "Coche des équipes dans les réglages de Sports Counter.";
    public string EmptyF1Title => En ? "No race right now" : "Pas de course en ce moment";
    public string EmptyF1Sub => En ? "Follow Formula 1 in the Sports Counter app." : "Suis la Formule 1 dans l'app Sports Counter.";
    public string FilterAll => En ? "Everything the app shows" : "Tout ce que l'app montre";
    public string Follow => En ? "Follow" : "Suivre";
    public string FilterNote => En
        ? "Each copy of the widget can follow something different: one team, one league, or everything."
        : "Chaque copie du widget peut suivre autre chose : une équipe, une ligue, ou tout.";
    public string Streak(char result, int n) => result == 'V'
        ? (En ? $"🔥 {n} wins in a row" : $"🔥 {n} victoires de suite")
        : (En ? $"❄️ {n} losses in a row" : $"❄️ {n} défaites de suite");
    public string FormLabel => En ? "Last 5" : "5 derniers";

    /// <summary>« 19 h 30 » en français, « 7:30 PM » en anglais.</summary>
    public string Clock(DateTimeOffset t) => En
        ? t.LocalDateTime.ToString("h:mm tt", Culture)
        : t.LocalDateTime.ToString("H' h 'mm", Culture);

    /// <summary>« Aujourd'hui », « Demain », « Samedi 5 décembre ».</summary>
    public string DayLabel(DateTime d)
    {
        var today = DateTime.Today;
        if (d.Date == today)
        {
            return En ? "Today" : "Aujourd'hui";
        }

        if (d.Date == today.AddDays(1))
        {
            return En ? "Tomorrow" : "Demain";
        }

        var s = d.ToString("dddd d MMMM", Culture);
        return char.ToUpper(s[0], Culture) + s[1..];
    }

    /// <summary>« dans 2 h 15 », « in 2h 15m ».</summary>
    public string Until(TimeSpan span)
    {
        var min = (int)Math.Ceiling(span.TotalMinutes);
        if (min <= 0)
        {
            return "";
        }

        if (min < 60)
        {
            return En ? $"in {min} min" : $"dans {min} min";
        }

        if (min < 24 * 60)
        {
            var (h, m) = (min / 60, min % 60);
            return En
                ? (m > 0 ? $"in {h}h {m:00}m" : $"in {h}h")
                : (m > 0 ? $"dans {h} h {m:00}" : $"dans {h} h");
        }

        var days = (int)Math.Round(span.TotalDays);
        return En ? $"in {days}d" : $"dans {days} j";
    }

    /// <summary>Avant le match : « 19 h 30 · dans 2 h 15 » (moins de 24 h), sinon « sam. 19 h 30 ».</summary>
    public string Countdown(DateTimeOffset? start)
    {
        if (start is not { } s)
        {
            return "";
        }

        var span = s - DateTimeOffset.Now;
        if (span <= TimeSpan.Zero)
        {
            return "";
        }

        if (span < TimeSpan.FromHours(24))
        {
            return $"{Clock(s)} · {Until(span)}";
        }

        return $"{s.LocalDateTime.ToString("ddd", Culture)} {Clock(s)}";
    }

    /// <summary>« 🚨 BUT !! MTL » ou « 🎩 TOUR DU CHAPEAU !! MTL ».</summary>
    public string GoalTitle(SnapshotGoal g) => $"{(g.Hat ? "🎩 " + HatTrick : "🚨 " + Goal)} {g.Team?.Abbr}";

    /// <summary>« Cole Caufield · Nick Suzuki, Lane Hutson » (ou « Sans passe »).</summary>
    public string GoalSub(SnapshotGoal g)
    {
        var help = g.Assists.Count > 0 ? string.Join(", ", g.Assists) : (g.Scorer.Length > 0 ? Unassisted : "");
        return g.Scorer.Length > 0 && help.Length > 0 ? $"{g.Scorer} · {help}" : g.Scorer + help;
    }

    public string Starting => En ? "🔴 Starting…" : "🔴 Début du match…";
    public string StartingShort => En ? "Starting…" : "Ça commence…";
    public string WinTitle(string abbr) => En ? $"🏆 {abbr} wins" : $"🏆 {abbr} gagne";
    public string LossTitle(string abbr) => En ? $"❌ {abbr} loses" : $"❌ {abbr} perd";
    public string DrawTitle => En ? "🤝 Draw" : "🤝 Match nul";
    public string FinalTitle => En ? "🏁 Final" : "🏁 Terminé";
    public string PinTip => En ? "Pin to the taskbar" : "Épingler dans la barre";
    public string UnpinTip => En ? "Unpin from the taskbar" : "Désépingler de la barre";

    public string Goal => En ? "GOAL!!" : "BUT !!";
    public string HatTrick => En ? "HAT TRICK!!" : "TOUR DU CHAPEAU !!";
    public string Assists => En ? "Assists" : "Passes";
    public string Unassisted => En ? "Unassisted" : "Sans passe";

    public string NoData => En ? "Open Sports Counter" : "Ouvre Sports Counter";
    public string NoDataLong => En
        ? "The widget shows the same games as the Sports Counter app. Start the app and they will appear here."
        : "Le widget montre les mêmes matchs que l'app Sports Counter. Lance l'app et ils apparaîtront ici.";
    public string NoGames => En ? "No games" : "Aucun match";
    public string NoGamesLong => En ? "No followed games right now." : "Aucun match suivi pour le moment.";
    public string OpenApp => En ? "Open Sports Counter" : "Ouvrir Sports Counter";
    public string Live(int n) => En ? $"{n} live" : $"{n} en direct";
    public string Updated(DateTimeOffset t) => En ? $"Updated at {t.LocalDateTime.ToString("h:mm tt", CultureInfo.InvariantCulture)}" : $"Mis à jour à {t.LocalDateTime.ToString("H' h 'mm", CultureInfo.InvariantCulture)}";
    public string Stale => En ? "Sports Counter isn't running" : "Sports Counter n'est pas ouvert";
    public string LiveOnly => En ? "Only live games in the taskbar (when there are some)" : "Seulement les matchs en direct dans la barre (quand il y en a)";
    public string Rotate => En ? "Switch game every" : "Changer de match toutes les";
    public string Seconds(int s) => En ? $"{s} seconds" : $"{s} secondes";
    public string ShowLogos => En ? "Team logos in the taskbar" : "Logos des équipes dans la barre";
    public string SettingsNote => En
        ? "Teams, leagues and language are chosen in the Sports Counter app."
        : "Les équipes, les ligues et la langue se choisissent dans l'app Sports Counter.";
}
