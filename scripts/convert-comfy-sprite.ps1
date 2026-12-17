<#
.SYNOPSIS
  Converts a raw AI-generated sprite (ComfyUI, PixelLab, etc. on a solid white background)
  into exact spec-compliant Sinistral Chronicles Pixel Edition PNG-32 asset(s).

.EXAMPLE
  # Round 1 (D113) — a base body: -Target body_a|body_b, outputs in assets/sprites/bases/body_<b>/
  # front -> dir_body_a_down_0.png + _1.png (walk) + body_a_bust.png (90x90); right also writes left_0/_1:
  .\scripts\convert-comfy-sprite.ps1 -InputFile "C:\Users\patri\Documents\ComfyUI\output\body_a_down.png"  -Target body_a -Pose down
  .\scripts\convert-comfy-sprite.ps1 -InputFile "C:\Users\patri\Documents\ComfyUI\output\body_a_right.png" -Target body_a -Pose right
  # battle -> body_a.png (idle) or body_a_attack / _cast / _hit.png (66x78):
  .\scripts\convert-comfy-sprite.ps1 -InputFile "C:\Users\patri\Documents\ComfyUI\output\body_a_idle.png"   -Target body_a -Pose idle

  # Round 8 (D114) — a wardrobe layer: -Pose layer -Base body_<b>_<pose> -> assets/sprites/overlays/
  # (the dressed frame minus the body frame; canvas + origin of the base frame are kept):
  .\scripts\convert-comfy-sprite.ps1 -InputFile "<dressed raw or body-canvas PNG>" -Target outfit_a -Pose layer -Base body_a_down

  # Convert a monster idle sprite -> writes idle (84x90 or 102x108) + roam (48x51):
  .\scripts\convert-comfy-sprite.ps1 -InputFile "C:\Users\patri\Documents\ComfyUI\output\slime.png" -Target enemy_slime -Pose idle
#>
param(
  [Parameter(Mandatory=$true)][string]$InputFile,
  [Parameter(Mandatory=$true)]
  [ValidateSet("body_a","body_b","enemy_slime","enemy_goblin","enemy_drake","enemy_golem","enemy_sinistral","mon_wayay","outfit_a","outfit_b","hood_a","hood_b","hair_short_a","hair_short_b","hair_long_b")]
  [string]$Target,
  [Parameter(Mandatory=$true)]
  [ValidateSet("down","up","right","idle","attack","cast","hit","back","layer")]
  [string]$Pose,
  # D114 layer mode only: the body frame the dressed frame was generated on — body_<a|b>_<pose>
  # (pose = down | up | right | left | idle | attack | cast | hit). Ignored by every other pose.
  [string]$Base = "",
  # D114 layer mode only: which palette the isolated layer is quantised to — a hero id
  # (cloth: cloak + accent, hair: hair + hairHi) or "neutral" (the default cloth / hair ramp).
  [ValidateSet("neutral","kael","lyra","torin","vesper","soren","bram")]
  [string]$Tint = "neutral",
  [string]$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
)

Add-Type -AssemblyName System.Drawing

if (-not (Test-Path $InputFile)) {
  Write-Error "Input file not found: $InputFile"
  exit 1
}

$csCode = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public class SinistralSpriteConverter {
    public struct RGB {
        public byte R, G, B;
        public int Tag; // 0=normal, 1=ink, 2=skin, 3=bright accent
        public RGB(byte r, byte g, byte b, int tag = 0) { R = r; G = g; B = b; Tag = tag; }
        public static RGB Hex(string h, int tag = 0) {
            h = h.TrimStart('#');
            byte r = System.Convert.ToByte(h.Substring(0, 2), 16);
            byte g = System.Convert.ToByte(h.Substring(2, 2), 16);
            byte b = System.Convert.ToByte(h.Substring(4, 2), 16);
            if (r == 255 && g == 255 && b == 255) return new RGB(0xf1, 0xf5, 0xf9, tag);
            if (r == 0 && g == 0 && b == 0) return new RGB(0x09, 0x0b, 0x10, 1);
            return new RGB(r, g, b, tag);
        }
        public RGB Mul(double f, int tag = 0) {
            return new RGB(
                (byte)Math.Min(0xf1, Math.Max(0x09, (int)Math.Round(R * f))),
                (byte)Math.Min(0xf5, Math.Max(0x0b, (int)Math.Round(G * f))),
                (byte)Math.Min(0xf9, Math.Max(0x10, (int)Math.Round(B * f))), tag);
        }
    }

    static RGB[] BuildPalette(string target) {
        var p = new List<RGB> { RGB.Hex("#090b10", 1) };
        Action<string, int> add = (hex, tag) => p.Add(RGB.Hex(hex, tag));
        Action<string> ramp = (hex) => {
            var b = RGB.Hex(hex);
            p.Add(b.Mul(1.55)); p.Add(b.Mul(1.3)); p.Add(b); p.Add(b.Mul(0.56)); p.Add(b.Mul(0.35));
        };

        switch (target) {
            // D113 — the TWO shared base bodies: ONE skin ramp for both mannequins (bible §3.1).
            // No second hue, no per-hero palette: everything a hero wears is a layer asset.
            case "body_a":
            case "body_b":
                add("#f2dcc4",2); add("#d8b499",2); add("#a98268",2); add("#7d5f4a",2);
                break;
            case "enemy_slime":
                foreach (var h in new[]{"#253022","#3b4a2f","#55683d","#6f8a50","#8aa862","#1a2218","#1d261a","#bfb397","#e6dec8","#7b715c","#5c5443","#4d7c0f"}) add(h,0);
                foreach (var h in new[]{"#a3e635","#d9f99d","#65a30d"}) add(h,3);
                break;
            case "enemy_goblin":
                foreach (var h in new[]{"#bfb397","#e6dec8","#7b715c","#5c5443","#2a2326","#3d3035","#4a3f3a","#8a7568","#2c2a29","#7b8490","#8a94a0","#7f1d1d"}) add(h,0);
                add("#f59e0b",3);
                break;
            case "enemy_drake":
                foreach (var h in new[]{"#232638","#1b1e2b","#bfb397","#e6dec8","#7b715c","#5c5443"}) add(h,0);
                foreach (var h in new[]{"#38bdf8","#7dd3fc","#a5f3fc"}) add(h,3);
                break;
            case "enemy_golem":
                foreach (var h in new[]{"#3b4757","#25303f","#7b715c","#0c1929","#bfb397","#e6dec8","#4b5a6e"}) add(h,0);
                foreach (var h in new[]{"#0284c7","#7dd3fc","#f1f5f9","#38bdf8"}) add(h,3);
                break;
            case "enemy_sinistral":
                foreach (var h in new[]{"#290c14","#4c111e","#1e2430","#0f131a","#64748b","#333c4d","#272f3d","#050608","#94a3b8","#b91c1c","#991b1b","#e6dec8","#bfb397"}) add(h,0);
                foreach (var h in new[]{"#c9a25e","#f97316","#fef08a","#ef4444"}) add(h,3);
                break;
            case "mon_wayay":
                foreach (var h in new[]{"#38bdf8","#0284c7","#7dd3fc","#bae6fd","#1d4ed8","#3b82f6","#e0f2fe","#1e40af","#60a5fa"}) add(h,0);
                foreach (var h in new[]{"#c084fc","#e9d5ff","#f1f5f9","#a5f3fc","#f0abfc","#a78bfa"}) add(h,3);
                break;
        }
        return p.ToArray();
    }

    static RGB Quantize(RGB[] pal, byte r, byte g, byte b) {
        int best = 0; long bestD = long.MaxValue;
        for (int i = 0; i < pal.Length; i++) {
            long dr = r - pal[i].R, dg = g - pal[i].G, db = b - pal[i].B;
            long rm = (r + pal[i].R) / 2;
            long d = (((512 + rm) * dr * dr) >> 8) + 4 * dg * dg + (((767 - rm) * db * db) >> 8);
            if (d < bestD) { bestD = d; best = i; }
        }
        return pal[best];
    }

    class Grid {
        public int W, H; public byte[,] R, G, B, A;
        public Grid(int w, int h) { W=w; H=h; R=new byte[w,h]; G=new byte[w,h]; B=new byte[w,h]; A=new byte[w,h]; }
        public void Set(int x, int y, byte r, byte g, byte b, byte a) { if(x>=0&&x<W&&y>=0&&y<H){R[x,y]=r;G[x,y]=g;B[x,y]=b;A[x,y]=a;} }
        public Grid Clone() { var c=new Grid(W,H); Array.Copy(R,c.R,R.Length); Array.Copy(G,c.G,G.Length); Array.Copy(B,c.B,B.Length); Array.Copy(A,c.A,A.Length); return c; }
        public void Save(string path) {
            using (var bmp = new Bitmap(W, H, PixelFormat.Format32bppArgb)) {
                for (int y=0;y<H;y++) for (int x=0;x<W;x++) bmp.SetPixel(x,y,Color.FromArgb(A[x,y],R[x,y],G[x,y],B[x,y]));
                bmp.Save(path, ImageFormat.Png);
            }
            Console.WriteLine("Saved: " + path + " (" + W + "x" + H + ")");
        }
    }

    static void ApplyOutline(Grid g) {
        int[] dx={1,-1,0,0}, dy={0,0,1,-1};
        bool[,] add = new bool[g.W, g.H];
        for (int y=0;y<g.H;y++) for (int x=0;x<g.W;x++) if (g.A[x,y]==0) {
            for (int d=0;d<4;d++) {
                int nx=x+dx[d], ny=y+dy[d];
                if (nx>=0&&nx<g.W&&ny>=0&&ny<g.H&&g.A[nx,ny]==255 && !(g.R[nx,ny]==0x09&&g.G[nx,ny]==0x0b&&g.B[nx,ny]==0x10)) {
                    add[x,y]=true; break;
                }
            }
        }
        for (int y=0;y<g.H;y++) for (int x=0;x<g.W;x++) if (add[x,y]) g.Set(x,y,0x09,0x0b,0x10,255);
    }

    static void BakeShadow(Grid g, double cx, double cy, double rx, double ry) {
        for (int y=(int)(cy-ry-1);y<=(int)(cy+ry+1);y++) for (int x=(int)(cx-rx-1);x<=(int)(cx+rx+1);x++) {
            if (x<0||x>=g.W||y<0||y>=g.H||g.A[x,y]!=0) continue;
            double ex=(x-cx)/rx, ey=(y-cy)/ry;
            if (ex*ex+ey*ey<=1.0) g.Set(x,y,0x09,0x0b,0x10,89);
        }
    }

    static Grid MakeWalk1(Grid f0, string dir, bool longRobe) {
        var f1 = new Grid(f0.W, f0.H);
        int split = longRobe ? 47 : 44;
        for (int y=1;y<split;y++) for (int x=0;x<f0.W;x++) if (f0.A[x,y]==255) f1.Set(x,y-1,f0.R[x,y],f0.G[x,y],f0.B[x,y],255);
        if (longRobe) {
            for (int y=split;y<f0.H;y++) { int sw=(y>=51)?2:1; for (int x=0;x<f0.W;x++) if (f0.A[x,y]==255) f1.Set(x+sw,y-1,f0.R[x,y],f0.G[x,y],f0.B[x,y],255); }
        } else if (dir=="down"||dir=="up") {
            for (int y=split;y<f0.H;y++) for (int x=0;x<f0.W;x++) if (f0.A[x,y]==255) f1.Set(x,(x<24)?y-2:y,f0.R[x,y],f0.G[x,y],f0.B[x,y],255);
            for (int x=24;x<f0.W;x++) if (f1.A[x,split-1]==0&&f1.A[x,split-2]==255&&f1.A[x,split]==255) f1.Set(x,split-1,f1.R[x,split],f1.G[x,split],f1.B[x,split],255);
        } else {
            for (int y=split;y<f0.H;y++) for (int x=0;x<f0.W;x++) if (f0.A[x,y]==255) {
                int nx=(x>=24)?x+2:x-1, ny=(x>=24)?y-1:y;
                if (nx>=1&&nx<f0.W-1) f1.Set(nx,ny,f0.R[x,y],f0.G[x,y],f0.B[x,y],255);
            }
        }
        ApplyOutline(f1);
        return f1;
    }

    static Grid MirrorX(Grid g) {
        var m = new Grid(g.W, g.H);
        for (int y=0;y<g.H;y++) for (int x=0;x<g.W;x++) m.Set(g.W-1-x,y,g.R[x,y],g.G[x,y],g.B[x,y],g.A[x,y]);
        return m;
    }

    // Shared geometry pipeline (flood-fill bg -> bbox -> scale to the feet line -> per-cell
    // majority vote) -> the 48x60 / 66x78 / 84x90 / 102x108 canvas with the ink outline applied.
    //   quantise = true  -> every cell snaps to `pal` (bodies, monsters)
    //   quantise = false -> the cell keeps its raw majority colour (D114 layer mode: the
    //                       dressed frame's real colours, so the garment can be isolated)
    static Grid BuildGrid(string inputPath, int CW, int CH, int feetY, int targetH, RGB[] pal,
                          bool protectSkin, bool quantise, out int tw, out int th, out int ox, out int oy) {
        int centerX = CW / 2;
        using (var src = new Bitmap(inputPath)) {
            int W = src.Width, H = src.Height;
            var bd = src.LockBits(new Rectangle(0,0,W,H), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            byte[] buf = new byte[W*H*4]; Marshal.Copy(bd.Scan0, buf, 0, buf.Length); src.UnlockBits(bd);

            bool[] isBg = new bool[W*H];
            var q = new Queue<int>();
            Action<int,int> enq = (x,y) => {
                if (x<0||x>=W||y<0||y>=H) return;
                int i=y*W+x; if (isBg[i]) return;
                int p=i*4; byte b=buf[p], g=buf[p+1], r=buf[p+2], a=buf[p+3];
                if (a < 30 || (r>=225 && g>=225 && b>=225 && Math.Abs(r-g)<22 && Math.Abs(g-b)<22)) { isBg[i]=true; q.Enqueue(i); }
            };
            for (int x=0;x<W;x++){enq(x,0);enq(x,H-1);} for (int y=0;y<H;y++){enq(0,y);enq(W-1,y);}
            while (q.Count>0) { int i=q.Dequeue(); int x=i%W, y=i/W; enq(x+1,y); enq(x-1,y); enq(x,y+1); enq(x,y-1); }

            int minX=W, minY=H, maxX=-1, maxY=-1;
            for (int y=0;y<H;y++) for (int x=0;x<W;x++) if (!isBg[y*W+x]) {
                if(x<minX)minX=x; if(x>maxX)maxX=x; if(y<minY)minY=y; if(y>maxY)maxY=y;
            }
            if (maxX < minX) throw new Exception("No foreground pixels detected.");

            int cw = maxX-minX+1, ch = maxY-minY+1;
            double sp = (double)ch / targetH;
            tw = (int)Math.Round(cw/sp); th = (int)Math.Round(ch/sp);
            if (tw > CW-2) { sp = (double)cw/(CW-2); tw = CW-2; th = (int)Math.Round(ch/sp); }
            if (th > feetY-1) { sp = (double)ch/(feetY-1); th = feetY-1; tw = (int)Math.Round(cw/sp); }
            ox = Math.Max(1, Math.Min(CW-1-tw, centerX - tw/2));
            oy = Math.Max(1, (feetY+1) - th);

            var grid = new Grid(CW, CH);
            for (int ty=0;ty<th;ty++) for (int tx=0;tx<tw;tx++) {
                int sx0=minX+(int)Math.Floor((tx+0.12)*sp), sx1=minX+(int)Math.Ceiling((tx+0.88)*sp);
                int sy0=minY+(int)Math.Floor((ty+0.12)*sp), sy1=minY+(int)Math.Ceiling((ty+0.88)*sp);
                int tot=0, fg=0, skinC=0, accC=0, skinK=0;
                var hist = new Dictionary<int,int>();
                for (int sy=sy0;sy<sy1;sy++) for (int sx=sx0;sx<sx1;sx++) {
                    if (sx<0||sx>=W||sy<0||sy>=H) continue;
                    tot++; int idx=sy*W+sx; if (isBg[idx]) continue;
                    fg++; int p=idx*4;
                    var qc = quantise ? Quantize(pal, buf[p+2], buf[p+1], buf[p]) : new RGB(buf[p+2], buf[p+1], buf[p], 0);
                    int key = (qc.R<<16)|(qc.G<<8)|qc.B;
                    hist[key] = hist.ContainsKey(key) ? hist[key]+1 : 1;
                    if (qc.Tag==2) { skinC++; skinK=key; }
                    if (qc.Tag==3) accC++;
                }
                if (tot>0 && fg*100 >= tot*40) {
                    int ck = 0;
                    if (protectSkin && ty < th*0.42 && skinC*100 >= fg*18) ck = skinK;
                    else if (accC*100 >= fg*28) {
                        int bw=-1;
                        foreach (var kv in hist) {
                            var test = Quantize(pal, (byte)((kv.Key>>16)&255), (byte)((kv.Key>>8)&255), (byte)(kv.Key&255));
                            if (test.Tag==3 && kv.Value>bw) { bw=kv.Value; ck=kv.Key; }
                        }
                    } else {
                        int bc=-1;
                        foreach (var kv in hist) if (kv.Value>bc) { bc=kv.Value; ck=kv.Key; }
                    }
                    grid.Set(ox+tx, oy+ty, (byte)((ck>>16)&255), (byte)((ck>>8)&255), (byte)(ck&255), 255);
                }
            }

            ApplyOutline(grid);
            return grid;
        }
    }

    static Grid LoadGrid(string path) {
        using (var bmp = new Bitmap(path)) {
            var g = new Grid(bmp.Width, bmp.Height);
            for (int y=0;y<g.H;y++) for (int x=0;x<g.W;x++) { var c = bmp.GetPixel(x,y); g.Set(x,y,c.R,c.G,c.B,c.A); }
            return g;
        }
    }

    // D114 — the palette an isolated wardrobe layer is quantised to: ink + a cloth ramp
    // (cloak + accent) or a hair ramp (hair + hairHi) of the -Tint hero, or the neutral ramp.
    static RGB[] BuildTintPalette(string layer, string tint) {
        var p = new List<RGB> { RGB.Hex("#090b10", 1) };
        Action<string> ramp = (hex) => {
            var b = RGB.Hex(hex);
            p.Add(b.Mul(1.55)); p.Add(b.Mul(1.3)); p.Add(b); p.Add(b.Mul(0.56)); p.Add(b.Mul(0.35));
        };
        bool hair = layer.StartsWith("hair_");
        string c1 = hair ? "#cbd5e1" : "#94a3b8";
        string c2 = hair ? "#e2e8f0" : "#475569";
        switch (tint) {
            case "kael":   c1 = hair ? "#4a2c24" : "#7f1d1d"; c2 = hair ? "#7c4a3a" : "#c9a25e"; break;
            case "lyra":   c1 = hair ? "#cbd5e1" : "#4c1d3d"; c2 = hair ? "#e2e8f0" : "#d4af63"; break;
            case "torin":  c1 = hair ? "#785a3a" : "#2d4034"; c2 = hair ? "#a37d52" : "#b88940"; break;
            case "vesper": c1 = hair ? "#1f2430" : "#1e3a42"; c2 = hair ? "#3f495c" : "#94a3b8"; break;
            case "soren":  c1 = hair ? "#3d2f28" : "#273549"; c2 = hair ? "#614c41" : "#c9a25e"; break;
            case "bram":   c1 = hair ? "#5b6470" : "#5c1d24"; c2 = hair ? "#8b95a3" : "#c2934c"; break;
        }
        ramp(c1); ramp(c2);
        return p.ToArray();
    }

    // D114 layer mode — -Pose layer -Base body_<b>_<pose>: the dressed frame MINUS the body
    // frame. No flood fill / crop / re-centre of the layer, no shadow, no MakeWalk1, no bust:
    // the base frame's own canvas and origin are kept and the file lands in
    // assets/sprites/overlays/<layer>_<view>_<stance>_<n>.png (§10.1 legacy-map tail).
    static void ConvertLayer(string inputPath, string layer, string baseName, string tint, string projectRoot) {
        string[] parts = (baseName ?? "").Split('_');
        string[] poses = { "down", "up", "right", "left", "idle", "attack", "cast", "hit" };
        if (parts.Length != 3 || parts[0] != "body" || (parts[1] != "a" && parts[1] != "b") || Array.IndexOf(poses, parts[2]) < 0)
            throw new Exception("-Pose layer needs -Base body_<a|b>_<pose> (pose = down | up | right | left | idle | attack | cast | hit)");
        string b = parts[1], bpose = parts[2];
        string bodyDir = Path.Combine(projectRoot, "assets", "sprites", "bases", "body_" + b);
        string basePath = bpose == "idle" ? Path.Combine(bodyDir, "body_" + b + ".png")
            : (bpose == "attack" || bpose == "cast" || bpose == "hit") ? Path.Combine(bodyDir, "body_" + b + "_" + bpose + ".png")
            : Path.Combine(bodyDir, "dir_body_" + b + "_" + bpose + "_0.png");
        if (!File.Exists(basePath)) throw new Exception("Base frame not found: " + basePath);
        bool isWorld = bpose == "down" || bpose == "up" || bpose == "right" || bpose == "left";
        string tail = isWorld ? ("world_" + bpose + "_idle_0") : ("battle_rear_" + bpose + "_0");

        var baseG = LoadGrid(basePath);
        Grid dressed;
        using (var probe = new Bitmap(inputPath)) {
            if (probe.Width == baseG.W && probe.Height == baseG.H) {
                dressed = LoadGrid(inputPath); // already on the body frame's own canvas
            } else {
                int tw, th, ox, oy; // a raw Comfy generation: the same geometry as the body frame
                dressed = BuildGrid(inputPath, baseG.W, baseG.H, isWorld ? 55 : 71, isWorld ? 46 : 58,
                    BuildPalette("body_" + b), true, false, out tw, out th, out ox, out oy);
            }
        }

        var pal = BuildTintPalette(layer, tint);
        var isolated = new Grid(baseG.W, baseG.H);
        for (int y=0;y<baseG.H;y++) for (int x=0;x<baseG.W;x++) {
            if (dressed.A[x,y] != 255) continue;
            byte r = dressed.R[x,y], g = dressed.G[x,y], bb = dressed.B[x,y];
            // every pixel the body already owns stays transparent
            if (baseG.A[x,y] == 255) {
                int d = Math.Abs(r - baseG.R[x,y]) + Math.Abs(g - baseG.G[x,y]) + Math.Abs(bb - baseG.B[x,y]);
                if (d <= 48) continue;
            }
            var qc = Quantize(pal, r, g, bb);
            isolated.Set(x, y, qc.R, qc.G, qc.B, 255);
        }
        ApplyOutline(isolated);
        string outDir = Path.Combine(projectRoot, "assets", "sprites", "overlays");
        Directory.CreateDirectory(outDir);
        isolated.Save(Path.Combine(outDir, layer + "_" + tail + ".png"));
    }

    public static void Convert(string inputPath, string target, string pose, string baseName, string tint, string projectRoot) {
        if (pose == "layer") { ConvertLayer(inputPath, target, baseName, tint, projectRoot); return; }

        var pal = BuildPalette(target);
        bool isBody = target == "body_a" || target == "body_b";
        string b = isBody ? target.Substring(5) : "";
        bool isBoss = target == "enemy_sinistral";
        bool isWorld = isBody && (pose=="down"||pose=="up"||pose=="right");
        int CW = isBody ? (isWorld ? 48 : 66) : (isBoss ? 102 : 84);
        int CH = isBody ? (isWorld ? 60 : 78) : (isBoss ? 108 : 90);
        int feetY = isBody ? (isWorld ? 55 : 71) : (isBoss ? 99 : 83);
        int targetH = isBody ? (isWorld ? 46 : 58) : (isBoss ? 86 : 68);
        int centerX = CW / 2;

        int tw, th, ox, oy;
        var grid = BuildGrid(inputPath, CW, CH, feetY, targetH, pal, isBody, true, out tw, out th, out ox, out oy);

        string outDir = isBody
            ? Path.Combine(projectRoot, "assets", "sprites", "bases", target)
            : Path.Combine(projectRoot, "assets", "sprites", "monsters");
        Directory.CreateDirectory(outDir);


            if (isWorld) {
                // D113: a naked mannequin has no robe hem — the walk frame is the leg stride for both bodies
                var f1 = MakeWalk1(grid, pose, false);
                BakeShadow(grid, 25.5, 55.5, 10.5, 2.5);
                BakeShadow(f1,   25.5, 55.5, 10.5, 2.5);
                string pfx = "dir_body_" + b + "_";
                grid.Save(Path.Combine(outDir, pfx + pose + "_0.png"));
                f1.Save(Path.Combine(outDir, pfx + pose + "_1.png"));
                if (pose == "right") {
                    MirrorX(grid).Save(Path.Combine(outDir, pfx + "left_0.png"));
                    MirrorX(f1).Save(Path.Combine(outDir, pfx + "left_1.png"));
                }
                if (pose == "down") {
                    using (var d0 = new Bitmap(Path.Combine(outDir, pfx + "down_0.png")))
                    using (var bust = new Bitmap(90, 90, PixelFormat.Format32bppArgb)) {
                        for (int y=0;y<30;y++) for (int x=0;x<30;x++) {
                            var c = d0.GetPixel(9+x, y);
                            for (int dy=0;dy<3;dy++) for (int dx=0;dx<3;dx++) bust.SetPixel(x*3+dx, y*3+dy, c);
                        }
                        string bp = Path.Combine(outDir, "body_" + b + "_bust.png");
                        bust.Save(bp, ImageFormat.Png);
                        Console.WriteLine("Saved: " + bp + " (90x90)");
                    }
                }
            } else if (isBody) {
                BakeShadow(grid, 35.0, 71.5, 16.5, 3.0);
                string fn = (pose=="idle") ? ("body_" + b + ".png") : ("body_" + b + "_" + pose + ".png");
                grid.Save(Path.Combine(outDir, fn));
            } else {
                BakeShadow(grid, centerX + 3, feetY + 1, isBoss ? 32 : 24, 4.0);
                string fn = (pose=="idle") ? (target + ".png") : (target + "_" + pose + ".png");
                grid.Save(Path.Combine(outDir, fn));
                if (pose == "idle") {
                    // Also generate 48x51 roam sprite
                    var roam = new Grid(48, 51);
                    double rsc = Math.Min(40.0/tw, 43.0/th);
                    int rtw=(int)Math.Round(tw*rsc), rth=(int)Math.Round(th*rsc);
                    int rox=(48-rtw)/2, roy=47-rth;
                    for (int ty=0;ty<rth;ty++) for (int tx=0;tx<rtw;tx++) {
                        int sx=ox+(int)Math.Floor((tx+0.5)/rsc), sy=oy+(int)Math.Floor((ty+0.5)/rsc);
                        if (sx>=0&&sx<CW&&sy>=0&&sy<CH&&grid.A[sx,sy]==255)
                            roam.Set(rox+tx, roy+ty, grid.R[sx,sy], grid.G[sx,sy], grid.B[sx,sy], 255);
                    }
                    ApplyOutline(roam);
                    BakeShadow(roam, 25, 47.5, Math.Min(19, rtw*0.45), 2.5);
                    roam.Save(Path.Combine(outDir, "dir_" + target + "_down_0.png"));
                }
            }
    }
}
"@

Add-Type -TypeDefinition $csCode -ReferencedAssemblies System.Drawing
[SinistralSpriteConverter]::Convert($InputFile, $Target, $Pose, $Base, $Tint, $ProjectRoot)
