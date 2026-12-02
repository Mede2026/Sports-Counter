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
    [JsonPropertyName("abbr")] public string Abbr { get; set; } = "";
    [JsonPropertyName("name")] public string Name { get; set; } = "";
    [JsonPropertyName("score")] public string Score { get; set; } = "";
    [JsonPropertyName("logo")] public string Logo { get; set; } = "";
    [JsonPropertyName("color")] public string Color { get; set; } = "";
    [JsonPropertyName("winner")] public bool Winner { get; set; }
}

public sealed class SnapshotGame
{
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

public sealed class SnapshotData
{
    [JsonPropertyName("updated")] public DateTimeOffset Updated { get; set; }
    [JsonPropertyName("lang")] public string Lang { get; set; } = "fr";
    [JsonPropertyName("games")] public List<SnapshotGame> Games { get; set; } = new();
    [JsonPropertyName("goal")] public SnapshotGoal? Goal { get; set; }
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
