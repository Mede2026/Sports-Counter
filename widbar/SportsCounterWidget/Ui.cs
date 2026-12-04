using Microsoft.UI;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Imaging;
using Microsoft.UI.Xaml.Shapes;
using Windows.UI;

namespace SportsCounterWidget;

// Petits morceaux d'interface partagés par l'aperçu, le panneau et les tuiles.
internal static class Ui
{
    public static readonly Color Red = Color.FromArgb(255, 239, 68, 68);
    public static readonly Color Green = Color.FromArgb(255, 52, 211, 153);
    public static readonly Color Amber = Color.FromArgb(255, 251, 191, 36);
    public static readonly Color Accent = Color.FromArgb(255, 74, 163, 255);
    public static readonly Color Grey = Color.FromArgb(255, 148, 163, 184);

    public static SolidColorBrush Brush(Color c) => new(c);

    public static Color Alpha(Color c, byte a) => Color.FromArgb(a, c.R, c.G, c.B);

    /// <summary>« #rrggbb » (ou « rrggbb ») en couleur ; le repli si le texte est illisible.</summary>
    public static Color Parse(string? hex, Color fallback)
    {
        var s = (hex ?? "").TrimStart('#');
        if (s.Length == 6 && uint.TryParse(s, System.Globalization.NumberStyles.HexNumber, null, out var v))
        {
            return Color.FromArgb(255, (byte)(v >> 16), (byte)(v >> 8), (byte)v);
        }

        return fallback;
    }

    /// <summary>Thème sombre, sauf si l'élément est clairement en thème clair.</summary>
    public static bool IsDark(FrameworkElement? el) => el?.ActualTheme != ElementTheme.Light;

    // Le verre de WidBar est derrière : des voiles blancs (thème sombre) ou
    // noirs (thème clair), jamais de couleur pleine.
    public static Color CardFill(bool dark) => dark ? Color.FromArgb(0x18, 255, 255, 255) : Color.FromArgb(0x0E, 0, 0, 0);

    public static Color CardStroke(bool dark) => dark ? Color.FromArgb(0x2A, 255, 255, 255) : Color.FromArgb(0x1C, 0, 0, 0);

    public static Color Ink(bool dark) => dark ? Colors.White : Color.FromArgb(255, 24, 24, 24);

    /// <summary>Un texte. <paramref name="weight"/> : 400 normal, 600 demi-gras, 700 gras.</summary>
    public static TextBlock Text(string text, double size, int weight = 400, double opacity = 1, Brush? fg = null, bool center = false, double maxWidth = double.PositiveInfinity)
    {
        var t = new TextBlock
        {
            Text = text,
            FontSize = size,
            Opacity = opacity,
            MaxWidth = maxWidth,
            TextTrimming = TextTrimming.CharacterEllipsis,
            MaxLines = 1,
            FontWeight = weight >= 700 ? FontWeights.Bold : weight >= 600 ? FontWeights.SemiBold : FontWeights.Normal,
        };
        if (fg is not null)
        {
            t.Foreground = fg;
        }

        if (center)
        {
            t.HorizontalAlignment = HorizontalAlignment.Center;
            t.TextAlignment = TextAlignment.Center;
        }

        return t;
    }

    public static Ellipse Dot(Color c, double size) => new()
    {
        Width = size,
        Height = size,
        Fill = Brush(c),
        VerticalAlignment = VerticalAlignment.Center,
    };

    /// <summary>Une pastille de texte arrondie (statut, ligue).</summary>
    public static Border Pill(UIElement content, Color fill) => new()
    {
        Background = Brush(fill),
        CornerRadius = new CornerRadius(10),
        Padding = new Thickness(8, 2, 8, 3),
        VerticalAlignment = VerticalAlignment.Center,
        Child = content,
    };

    /// <summary>Pastille « ● texte » rouge pour le direct.</summary>
    public static Border LivePill(string text, double size = 11)
    {
        var row = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 5 };
        row.Children.Add(Dot(Red, 6));
        row.Children.Add(Text(text, size, 600, 1, Brush(Color.FromArgb(255, 252, 165, 165)), maxWidth: 200));
        return Pill(row, Alpha(Red, 0x38));
    }

    public static Border TextPill(string text, Color tint, bool dark, double size = 11) =>
        Pill(Text(text, size, 600, 0.95, Brush(dark ? Colors.White : Ink(false)), maxWidth: 200), Alpha(tint, dark ? (byte)0x30 : (byte)0x26));

    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(15) };
    private static readonly Dictionary<string, byte[]> LogoBytes = new();
    private static readonly Dictionary<string, BitmapImage> Bitmaps = new();
    private static readonly HashSet<string> Opened = new();

    /// <summary>
    /// Logo d'équipe. Dessous, toujours une pastille de couleur avec le sigle : elle
    /// reste visible tant que l'image n'est pas là (ou si elle ne vient jamais),
    /// au lieu d'un trou. Si le chargement de WinUI échoue, on télécharge l'image nous-mêmes.
    /// </summary>
    public static FrameworkElement Logo(string? logo, string abbr, string? color, double size)
    {
        var host = new Grid
        {
            Width = size,
            Height = size,
            VerticalAlignment = VerticalAlignment.Center,
            HorizontalAlignment = HorizontalAlignment.Center,
        };

        var badge = new Grid
        {
            CornerRadius = new CornerRadius(size / 2),
            Background = Brush(Parse(color, Color.FromArgb(255, 90, 100, 120))),
        };
        badge.Children.Add(new TextBlock
        {
            Text = abbr.Length > 3 ? abbr[..3] : abbr,
            FontSize = size * 0.34,
            FontWeight = FontWeights.Bold,
            Foreground = Brush(Colors.White),
            HorizontalAlignment = HorizontalAlignment.Center,
            VerticalAlignment = VerticalAlignment.Center,
        });
        host.Children.Add(badge);

        if (Uri.TryCreate(logo, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps)
        {
            // Une image gardée en mémoire par adresse : à chaque redessin, le logo est
            // déjà décodé. Sans ça, la pastille de secours puis le logo se succédaient
            // et le logo semblait clignoter.
            var key = uri.ToString();
            BitmapImage bitmap;
            lock (Bitmaps)
            {
                if (!Bitmaps.TryGetValue(key, out bitmap!))
                {
                    bitmap = new BitmapImage(uri) { DecodePixelWidth = 128 };
                    bitmap.ImageOpened += (_, _) => Opened.Add(key); // chargée une fois pour toutes
                    Bitmaps[key] = bitmap;
                }
            }

            var image = new Image { Stretch = Stretch.Uniform, Source = bitmap };
            if (Opened.Contains(key) || bitmap.PixelWidth > 0)
            {
                badge.Visibility = Visibility.Collapsed;
            }
            else
            {
                var retried = false;
                image.ImageOpened += (_, _) =>
                {
                    Opened.Add(key);
                    badge.Visibility = Visibility.Collapsed;
                };
                image.ImageFailed += (_, e) =>
                {
                    System.Diagnostics.Trace.WriteLine($"[SportsCounter] Logo {uri} : {e.ErrorMessage}");
                    if (!retried)
                    {
                        retried = true;
                        _ = LoadByHand(image, badge, key);
                    }
                };
            }

            host.Children.Add(image);
        }

        return host;
    }

    /// <summary>Télécharge le logo avec .NET puis l'affiche (si le chargement de WinUI n'a pas marché).</summary>
    private static async Task LoadByHand(Image image, UIElement badge, string url)
    {
        try
        {
            byte[]? bytes;
            lock (LogoBytes)
            {
                LogoBytes.TryGetValue(url, out bytes);
            }

            if (bytes is null)
            {
                bytes = await Http.GetByteArrayAsync(url);
                lock (LogoBytes)
                {
                    LogoBytes[url] = bytes;
                }
            }

            using var stream = new Windows.Storage.Streams.InMemoryRandomAccessStream();
            using (var writer = new Windows.Storage.Streams.DataWriter(stream))
            {
                writer.WriteBytes(bytes);
                await writer.StoreAsync();
                writer.DetachStream();
            }

            stream.Seek(0);
            var bitmap = new BitmapImage();
            await bitmap.SetSourceAsync(stream);
            image.Source = bitmap;
            lock (Bitmaps)
            {
                Bitmaps[url] = bitmap;
            }

            Opened.Add(url);
            badge.Visibility = Visibility.Collapsed;
        }
        catch (Exception ex)
        {
            System.Diagnostics.Trace.WriteLine($"[SportsCounter] Logo {url} (à la main) : {ex.Message}");
        }
    }

    public static FrameworkElement Logo(SnapshotTeam t, double size) => Logo(t.Logo, t.Abbr, t.Color, size);

    /// <summary>Cinq points : vert (V), rouge (D), gris (N), les plus récents à droite.</summary>
    public static UIElement FormDots(string form, double size = 7)
    {
        var row = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 3, HorizontalAlignment = HorizontalAlignment.Center };
        foreach (var r in form)
        {
            row.Children.Add(Dot(r == 'V' ? Green : r == 'D' ? Red : Grey, size));
        }

        return row;
    }

    /// <summary>Fond « face-à-face » : la couleur d'une équipe à gauche, de l'autre à droite.</summary>
    public static Brush Versus(Color left, Color right, bool dark)
    {
        var a = dark ? (byte)0x44 : (byte)0x30;
        var brush = new LinearGradientBrush
        {
            StartPoint = new Windows.Foundation.Point(0, 0.5),
            EndPoint = new Windows.Foundation.Point(1, 0.5),
        };
        brush.GradientStops.Add(new GradientStop { Color = Alpha(left, a), Offset = 0.0 });
        brush.GradientStops.Add(new GradientStop { Color = CardFill(dark), Offset = 0.5 });
        brush.GradientStops.Add(new GradientStop { Color = Alpha(right, a), Offset = 1.0 });
        return brush;
    }

    /// <summary>Une carte cliquable : un bouton sans cadre qui garde la forme de la carte.</summary>
    public static Button Clickable(UIElement card, Action onClick)
    {
        var b = new Button
        {
            Content = card,
            Padding = new Thickness(0),
            BorderThickness = new Thickness(0),
            Background = Brush(Colors.Transparent),
            HorizontalAlignment = HorizontalAlignment.Stretch,
            HorizontalContentAlignment = HorizontalAlignment.Stretch,
            CornerRadius = new CornerRadius(16),
        };
        b.Click += (_, _) => onClick();
        return b;
    }
}
