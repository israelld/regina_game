param([switch]$AttackOnly)

Add-Type -AssemblyName System.Drawing

$source = @"
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

public static class EntregaTitulosSpriteGenerator
{
    static readonly Random Rng = new Random(7);
    static Color C(string hex) { return ColorTranslator.FromHtml(hex); }

    static Bitmap NewBitmap(int w, int h, out Graphics g)
    {
        var bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb);
        g = Graphics.FromImage(bmp);
        g.Clear(Color.Transparent);
        g.InterpolationMode = InterpolationMode.NearestNeighbor;
        g.SmoothingMode = SmoothingMode.None;
        g.PixelOffsetMode = PixelOffsetMode.Half;
        return bmp;
    }

    static void Rect(Graphics g, int x, int y, int w, int h, string hex)
    {
        using (var brush = new SolidBrush(C(hex))) g.FillRectangle(brush, x, y, w, h);
    }

    static void Line(Graphics g, int x1, int y1, int x2, int y2, string hex, int width = 1)
    {
        using (var pen = new Pen(C(hex), width)) g.DrawLine(pen, x1, y1, x2, y2);
    }

    static void Poly(Graphics g, int ox, int oy, int[] pts, string hex)
    {
        var points = new Point[pts.Length / 2];
        for (int i = 0; i < pts.Length; i += 2) points[i / 2] = new Point(ox + pts[i], oy + pts[i + 1]);
        using (var brush = new SolidBrush(C(hex))) g.FillPolygon(brush, points);
    }

    static void Save(Bitmap bmp, string path)
    {
        bmp.Save(path, ImageFormat.Png);
        bmp.Dispose();
    }

    static void Regina(Graphics g, int ox, string pose, int attack)
    {
        string skin = "#f0aa7d", shade = "#c97958", hair = "#3b211a", hair2 = "#1c1110";
        string blouse = "#68b9e8", blouse2 = "#2f7dad", vest = "#183f5d", skirt = "#243145";
        string boot = "#2b1b16", outline = "#171820";

        int llx = 0, lly = 0, lrx = 0, lry = 0, alx = 0, aly = 0, arx = 0, ary = 0, bob = 0;
        switch (pose)
        {
            case "walk0": llx = -4; lly = 1; lrx = 3; alx = 3; arx = -2; ary = 1; break;
            case "walk1": llx = -1; lrx = 1; alx = 1; arx = -1; bob = -1; break;
            case "walk2": llx = 3; lrx = -4; lry = 1; alx = -2; aly = 1; arx = 3; break;
            case "walk3": llx = 1; lrx = -1; alx = -1; arx = 1; bob = -1; break;
            case "jump0": llx = -4; lly = -2; lrx = 3; lry = -2; aly = -4; ary = -3; bob = 2; break;
            case "jump1": llx = -5; lly = -5; lrx = 5; lry = -4; alx = -4; aly = -7; arx = 5; ary = -6; bob = -3; break;
            case "jump2": llx = -2; lly = -3; lrx = 5; lry = -2; alx = -4; aly = -2; arx = 4; ary = -1; bob = -1; break;
            case "jump3": llx = -3; lrx = 3; alx = -1; aly = 1; arx = 1; ary = 1; bob = 1; break;
        }

        int y = bob;
        Rect(g, ox + 15, 58, 34, 3, "#2a1b17");

        Rect(g, ox + 20 + llx, 39 + lly + y, 8, 14, outline);
        Rect(g, ox + 21 + llx, 40 + lly + y, 6, 13, skirt);
        Rect(g, ox + 35 + lrx, 39 + lry + y, 8, 14, outline);
        Rect(g, ox + 36 + lrx, 40 + lry + y, 6, 13, skirt);
        Rect(g, ox + 17 + llx, 52 + lly + y, 13, 5, boot);
        Rect(g, ox + 34 + lrx, 52 + lry + y, 13, 5, boot);

        Poly(g, ox, 25 + y, new int[] { 19,0, 45,0, 50,19, 42,33, 22,33, 14,19 }, outline);
        Poly(g, ox, 27 + y, new int[] { 22,0, 42,0, 46,16, 39,29, 25,29, 18,16 }, blouse);
        Rect(g, ox + 27, 28 + y, 10, 28, blouse2);
        Rect(g, ox + 30, 29 + y, 5, 26, vest);
        Rect(g, ox + 23, 33 + y, 4, 3, "#bde7ff");
        Rect(g, ox + 38, 33 + y, 4, 3, "#bde7ff");
        Rect(g, ox + 25, 44 + y, 15, 2, "#13293d");

        if (attack > 0)
        {
            Rect(g, ox + 15, 30 + y, 9, 18, outline);
            Rect(g, ox + 16, 31 + y, 7, 15, skin);
            int[] handX = { 57, 60, 58, 55, 51, 48 };
            int[] handY = { 26, 25, 28, 33, 38, 42 };
            int hx = handX[attack - 1], hy = handY[attack - 1];
            Line(g, ox + 44, 33 + y, ox + hx, hy + y, outline, 8);
            Line(g, ox + 45, 33 + y, ox + hx - 1, hy + y, skin, 5);
            Rect(g, ox + hx - 2, hy - 2 + y, 5, 5, skin);
        }
        else
        {
            Rect(g, ox + 14 + alx, 30 + aly + y, 10, 18, outline);
            Rect(g, ox + 15 + alx, 31 + aly + y, 8, 15, skin);
            Rect(g, ox + 40 + arx, 30 + ary + y, 10, 18, outline);
            Rect(g, ox + 41 + arx, 31 + ary + y, 8, 15, skin);
        }

        Rect(g, ox + 28, 21 + y, 9, 6, shade);
        Rect(g, ox + 19, 8 + y, 26, 22, hair2);
        Rect(g, ox + 17, 12 + y, 30, 18, hair);
        Rect(g, ox + 21, 14 + y, 24, 18, skin);
        Rect(g, ox + 18, 20 + y, 4, 7, skin);
        Rect(g, ox + 44, 20 + y, 4, 7, skin);
        Rect(g, ox + 22, 11 + y, 7, 5, hair);
        Rect(g, ox + 35, 11 + y, 9, 4, hair);
        Rect(g, ox + 27, 21 + y, 3, 3, outline);
        Rect(g, ox + 37, 21 + y, 3, 3, outline);
        Rect(g, ox + 32, 25 + y, 7, 2, "#8f3e37");
        Rect(g, ox + 23, 17 + y, 3, 3, "#f6c29b");
        Rect(g, ox + 40, 16 + y, 3, 3, "#f6c29b");
    }

    static void Npc(Graphics g, int ox, int variant, int frame)
    {
        string[] skin = { "#b97855", "#e2a06f", "#c88b64", "#8b5e45", "#e7b083", "#9f6a4d" };
        string[] clothes = { "#8bbf42", "#c95e3d", "#d6a84a", "#5ca1c9", "#8d6bb3", "#dd7e6b" };
        string[] pants = { "#3e4837", "#4b2d2a", "#54412d", "#283b4a", "#3c3450", "#59343c" };
        string outline = "#161719", hair = variant == 1 || variant == 5 ? "#4a261d" : "#25201d";
        int bob = frame == 1 ? -1 : 0;
        int step = frame == 0 ? -2 : frame == 2 ? 2 : 0;

        Rect(g, ox + 10, 44, 28, 3, "#2a1b17");
        Rect(g, ox + 16 + step, 29 + bob, 7, 14, outline);
        Rect(g, ox + 17 + step, 30 + bob, 5, 13, pants[variant]);
        Rect(g, ox + 27 - step, 29 + bob, 7, 14, outline);
        Rect(g, ox + 28 - step, 30 + bob, 5, 13, pants[variant]);
        Rect(g, ox + 14 + step, 41 + bob, 10, 4, outline);
        Rect(g, ox + 27 - step, 41 + bob, 10, 4, outline);
        Poly(g, ox, 19 + bob, new int[] { 14,0, 34,0, 38,16, 31,27, 17,27, 10,16 }, outline);
        Poly(g, ox, 21 + bob, new int[] { 16,0, 32,0, 35,13, 29,23, 19,23, 13,13 }, clothes[variant]);
        Rect(g, ox + 9, 23 + bob, 8, 13, outline);
        Rect(g, ox + 10, 24 + bob, 6, 11, skin[variant]);
        Rect(g, ox + 32, 23 + bob, 8, 13, outline);
        Rect(g, ox + 33, 24 + bob, 6, 11, skin[variant]);
        Rect(g, ox + 16, 7 + bob, 18, 15, hair);
        Rect(g, ox + 14, 11 + bob, 22, 14, skin[variant]);
        Rect(g, ox + 18, 15 + bob, 2, 2, outline);
        Rect(g, ox + 29, 15 + bob, 2, 2, outline);
        Rect(g, ox + 22, 20 + bob, 6, 1, "#7c332e");
        if (variant == 2 || variant == 3) Rect(g, ox + 13, 8 + bob, 24, 4, "#ded0a0");
        if (variant == 4) Rect(g, ox + 15, 5 + bob, 20, 3, "#efc95a");
    }

    static void GenerateBackground(string path)
    {
        Graphics g;
        var bg = NewBitmap(1000, 700, out g);
        for (int y = 0; y < 700; y += 2)
        {
            double t = y / 700.0;
            int r = (int)(22 + 180 * t);
            int gr = (int)(34 + 85 * t);
            int b = (int)(69 - 36 * t);
            Rect(g, 0, y, 1000, 2, ColorTranslator.ToHtml(Color.FromArgb(r, gr, Math.Max(18, b))));
        }
        Rect(g, 782, 92, 128, 128, "#ef9a42");
        Rect(g, 798, 108, 96, 96, "#ffca63");
        Poly(g, 0, 430, new int[] { -80,220, 140,58, 320,220 }, "#3d1830");
        Poly(g, 330, 452, new int[] { 0,198, 210,48, 460,198 }, "#321426");
        Poly(g, 620, 436, new int[] { 0,214, 170,82, 460,214 }, "#26101e");
        Rect(g, 0, 622, 1000, 78, "#4a2218");
        for (int i = 0; i < 80; i++) Rect(g, Rng.Next(0, 1000), Rng.Next(620, 700), Rng.Next(6, 22), 2, "#6b3320");
        Rect(g, 116, 578, 62, 44, "#5a2b1d");
        Poly(g, 108, 570, new int[] { 0,15, 40,-16, 83,15 }, "#793b22");
        Rect(g, 130, 592, 15, 30, "#261312");
        Rect(g, 152, 590, 16, 12, "#f1b453");
        Rect(g, 732, 584, 78, 38, "#4a241a");
        Poly(g, 722, 578, new int[] { 0,12, 50,-18, 98,12 }, "#72351f");
        Rect(g, 755, 596, 20, 26, "#241210");
        Save(bg, path);
    }

    static void GenerateTileset(string path)
    {
        Graphics g;
        var tile = NewBitmap(128, 32, out g);
        for (int x = 0; x < 128; x += 16)
        {
            Rect(g, x, 0, 16, 32, "#5a2b1d");
            Rect(g, x, 0, 16, 5, "#c98938");
            Rect(g, x, 5, 16, 4, "#8a4a25");
            Rect(g, x + 1, 12, 14, 2, "#74371f");
            Rect(g, x + 4, 22, 10, 2, "#3b1e18");
        }
        Rect(g, 0, 0, 2, 32, "#271411");
        Rect(g, 126, 0, 2, 32, "#271411");
        Save(tile, path);
    }

    static void GenerateProps(string path)
    {
        Graphics g;
        var props = NewBitmap(192, 32, out g);
        for (int i = 0; i < 3; i++)
        {
            int x = i * 32 + 10;
            Rect(g, x + 6, 5, 7, 25, "#1f5a31");
            Rect(g, x, 15, 19, 5, "#28703d");
            Rect(g, x + 1, 10, 5, 13, "#1f5a31");
            Rect(g, x + 15, 12, 5, 12, "#1f5a31");
            Rect(g, x + 7, 4, 5, 1, "#6bbf59");
        }
        Rect(g, 103, 9, 20, 20, "#b8893e");
        Rect(g, 106, 12, 14, 14, "#fff1bd");
        Rect(g, 109, 16, 8, 1, "#7f5b23");
        Rect(g, 109, 20, 6, 1, "#7f5b23");
        Rect(g, 151, 10, 30, 19, "#5b2a1e");
        Rect(g, 156, 14, 20, 2, "#d49c45");
        Rect(g, 156, 19, 17, 2, "#d49c45");
        Rect(g, 149, 29, 34, 3, "#251410");
        Save(props, path);
    }

    public static void GenerateAttack(string dir)
    {
        const int frameSize = 64;
        const int frameCount = 6;
        Graphics g;
        var attack = NewBitmap(frameSize * frameCount, frameSize, out g);
        for (int i = 0; i < frameCount; i++)
        {
            int x = i * frameSize;
            g.SetClip(new Rectangle(x, 0, frameSize, frameSize));
            Regina(g, x, "walk1", i + 1);
        }
        g.Dispose();
        Save(attack, Path.Combine(dir, "ataque.png"));
    }

    public static void Generate(string dir)
    {
        Directory.CreateDirectory(dir);
        Graphics g;

        var walk = NewBitmap(256, 64, out g);
        Regina(g, 0, "walk0", 0); Regina(g, 64, "walk1", 0); Regina(g, 128, "walk2", 0); Regina(g, 192, "walk3", 0);
        g.Dispose(); Save(walk, Path.Combine(dir, "caminhada.png"));

        var jump = NewBitmap(256, 64, out g);
        Regina(g, 0, "jump0", 0); Regina(g, 64, "jump1", 0); Regina(g, 128, "jump2", 0); Regina(g, 192, "jump3", 0);
        g.Dispose(); Save(jump, Path.Combine(dir, "pulo.png"));

        GenerateAttack(dir);

        var projectile = NewBitmap(64, 16, out g);
        Poly(g, 0, 0, new int[] { 8,1, 15,8, 8,15, 1,8 }, "#6b5520");
        Poly(g, 0, 0, new int[] { 8,2, 14,8, 8,14, 2,8 }, "#fff5c9"); Rect(g, 6, 7, 5, 1, "#d7b85b");
        Poly(g, 16, 0, new int[] { 4,2, 14,5, 11,14, 1,11 }, "#6b5520");
        Poly(g, 16, 0, new int[] { 5,3, 13,5, 10,13, 2,11 }, "#fff5c9"); Rect(g, 21, 7, 6, 1, "#d7b85b");
        Rect(g, 33, 4, 14, 9, "#6b5520"); Rect(g, 34, 5, 12, 7, "#fff5c9"); Rect(g, 36, 7, 8, 1, "#d7b85b"); Rect(g, 36, 10, 6, 1, "#d7b85b");
        Poly(g, 48, 0, new int[] { 2,5, 12,2, 15,11, 5,14 }, "#6b5520");
        Poly(g, 48, 0, new int[] { 3,5, 11,3, 14,11, 6,13 }, "#fff5c9"); Rect(g, 54, 7, 6, 1, "#d7b85b");
        g.Dispose(); Save(projectile, Path.Combine(dir, "projetil.png"));

        var npcs = NewBitmap(288, 48, out g);
        for (int i = 0; i < 6; i++) Npc(g, i * 48, i, i % 3);
        g.Dispose(); Save(npcs, Path.Combine(dir, "moradores.png"));

        GenerateBackground(Path.Combine(dir, "background.png"));
        GenerateTileset(Path.Combine(dir, "tileset.png"));
        GenerateProps(Path.Combine(dir, "props.png"));
    }
}
"@

Add-Type -TypeDefinition $source -ReferencedAssemblies System.Drawing
$spriteDirectory = (Resolve-Path "$PSScriptRoot\..\public\games\entrega-titulos\sprites").Path
if ($AttackOnly) {
    [EntregaTitulosSpriteGenerator]::GenerateAttack($spriteDirectory)
} else {
    [EntregaTitulosSpriteGenerator]::Generate($spriteDirectory)
}
