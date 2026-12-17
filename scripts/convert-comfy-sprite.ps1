<#
.SYNOPSIS
  Converts a raw AI-generated sprite (ComfyUI, PixelLab, etc. on a solid white background)
  into exact spec-compliant Sinistral Chronicles Pixel Edition PNG-32 asset(s).

.EXAMPLE
  # Convert Lyra's front sprite -> writes down_0, down_1 (hem sway), and 90x90 bust:
  .\scripts\convert-comfy-sprite.ps1 -InputFile "C:\Users\patri\Documents\ComfyUI\output\lyra_down.png" -Target lyra -Pose down

  # Convert Lyra's right sprite -> writes right_0, right_1, left_0, left_1:
  .\scripts\convert-comfy-sprite.ps1 -InputFile "C:\Users\patri\Documents\ComfyUI\output\lyra_right.png" -Target lyra -Pose right

  # Convert a monster idle sprite -> writes idle (84x90 or 102x108) + roam (48x51):
  .\scripts\convert-comfy-sprite.ps1 -InputFile "C:\Users\patri\Documents\ComfyUI\output\slime.png" -Target enemy_slime -Pose idle
#>
param(
  [Parameter(Mandatory=$true)][string]$InputFile,
  [Parameter(Mandatory=$true)]
  [ValidateSet("kael","lyra","torin","vesper","soren","bram","enemy_slime","enemy_goblin","enemy_drake","enemy_golem","enemy_sinistral","mon_wayay")]
  [string]$Target,
  [Parameter(Mandatory=$true)]
  [ValidateSet("down","up","right","idle","attack","cast","hit","back")]
  [string]$Pose,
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
            case "kael":
                ramp("#7f1d1d"); add("#4a2c24",0); add("#7c4a3a",0); add("#d8b499",2); add("#a98268",2);
                ramp("#c9a25e"); add("#e2e8f0",0); add("#94a3b8",0); add("#475569",0); add("#293240",0);
                add("#fdba74",3); add("#fb923c",3); add("#f59e0b",3); add("#7c2d12",0); add("#fde68a",3);
                add("#5c4234",0); add("#3a2920",0); add("#241812",0); add("#f1f5f9",0); add("#c8d2e0",0); add("#8996a8",0);
                break;
            case "lyra":
                add("#d8b499",2); add("#a98268",2); add("#cbd5e1",0); add("#e2e8f0",0); add("#8a95a3",0);
                ramp("#4c1d3d"); add("#6b7280",0); add("#374151",0); ramp("#d4af63");
                add("#991b1b",0); add("#dc2626",0); add("#450a0a",0); add("#2b0606",0); add("#f59e0b",3);
                ramp("#6b4f35"); add("#a78bfa",3); add("#e9d5ff",3); add("#e5e7eb",0); add("#f1f5f9",0);
                break;
            case "torin":
                add("#d8b499",2); add("#a98268",2); add("#785a3a",0); add("#a37d52",0); add("#473522",0);
                ramp("#2d4034"); add("#8b949e",0); add("#464f5a",0); ramp("#b88940");
                add("#7d93a8",0); add("#bae6fd",3); add("#334155",0); add("#1f2836",0); add("#e0f2fe",3);
                add("#1e3a5f",0); add("#94a3b8",0); add("#241812",0);
                break;
            case "vesper":
                add("#d8b499",2); add("#a98268",2); add("#1f2430",0); add("#3f495c",0);
                ramp("#1e3a42"); add("#5c6670",0); add("#2f3640",0); add("#94a3b8",0);
                add("#7c5a3a",0); add("#a8845c",0); add("#3f2d1e",0); add("#241a12",0); add("#c9a25e",3);
                add("#4ade80",3); add("#bbf7d0",3); add("#14532d",0); add("#166534",0);
                add("#fde047",3); add("#fef9c3",3);
                break;
            case "soren":
                add("#d8b499",2); add("#a98268",2); add("#3d2f28",0); add("#614c41",0);
                ramp("#273549"); add("#7a8694",0); add("#9ca8b8",0); add("#434c59",0); add("#262b33",0);
                ramp("#c9a25e"); ramp("#8c6239"); add("#cbd5e1",0); add("#bef264",3);
                break;
            case "bram":
                add("#d8b499",2); add("#a98268",2); add("#5b6470",0); add("#8b95a3",0); add("#353b42",0);
                ramp("#5c1d24"); add("#9aa3ad",0); add("#c8d2de",0); add("#454d59",0); add("#272c33",0);
                ramp("#c2934c"); ramp("#78573a"); add("#fcd34d",3); add("#fef3c7",3);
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

    public static void Convert(string inputPath, string target, string pose, string projectRoot) {
        var pal = BuildPalette(target);
        bool isHero = !target.StartsWith("enemy_") && target != "mon_wayay";
        bool isBoss = target == "enemy_sinistral";
        bool isWorld = isHero && (pose=="down"||pose=="up"||pose=="right");
        int CW = isHero ? (isWorld ? 48 : 66) : (isBoss ? 102 : 84);
        int CH = isHero ? (isWorld ? 60 : 78) : (isBoss ? 108 : 90);
        int feetY = isHero ? (isWorld ? 55 : 71) : (isBoss ? 99 : 83);
        int targetH = isHero ? (isWorld ? 46 : 58) : (isBoss ? 86 : 68);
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
            int tw = (int)Math.Round(cw/sp), th = (int)Math.Round(ch/sp);
            if (tw > CW-2) { sp = (double)cw/(CW-2); tw = CW-2; th = (int)Math.Round(ch/sp); }
            if (th > feetY-1) { sp = (double)ch/(feetY-1); th = feetY-1; tw = (int)Math.Round(cw/sp); }
            int ox = Math.Max(1, Math.Min(CW-1-tw, centerX - tw/2));
            int oy = Math.Max(1, (feetY+1) - th);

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
                    var qc = Quantize(pal, buf[p+2], buf[p+1], buf[p]);
                    int key = (qc.R<<16)|(qc.G<<8)|qc.B;
                    hist[key] = hist.ContainsKey(key) ? hist[key]+1 : 1;
                    if (qc.Tag==2) { skinC++; skinK=key; }
                    if (qc.Tag==3) accC++;
                }
                if (tot>0 && fg*100 >= tot*40) {
                    int ck = 0;
                    if (isHero && ty < th*0.42 && skinC*100 >= fg*18) ck = skinK;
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

            string outDir = isHero
                ? Path.Combine(projectRoot, "assets", "sprites", target)
                : Path.Combine(projectRoot, "assets", "sprites", "monsters");
            Directory.CreateDirectory(outDir);

            if (isWorld) {
                var f1 = MakeWalk1(grid, pose, target == "lyra");
                BakeShadow(grid, 25.5, 55.5, 10.5, 2.5);
                BakeShadow(f1,   25.5, 55.5, 10.5, 2.5);
                grid.Save(Path.Combine(outDir, "dir_hero_" + target + "_" + pose + "_0.png"));
                f1.Save(Path.Combine(outDir, "dir_hero_" + target + "_" + pose + "_1.png"));
                if (pose == "right") {
                    MirrorX(grid).Save(Path.Combine(outDir, "dir_hero_" + target + "_left_0.png"));
                    MirrorX(f1).Save(Path.Combine(outDir, "dir_hero_" + target + "_left_1.png"));
                }
                if (pose == "down") {
                    using (var d0 = new Bitmap(Path.Combine(outDir, "dir_hero_" + target + "_down_0.png")))
                    using (var bust = new Bitmap(90, 90, PixelFormat.Format32bppArgb)) {
                        for (int y=0;y<30;y++) for (int x=0;x<30;x++) {
                            var c = d0.GetPixel(9+x, y);
                            for (int dy=0;dy<3;dy++) for (int dx=0;dx<3;dx++) bust.SetPixel(x*3+dx, y*3+dy, c);
                        }
                        string bp = Path.Combine(outDir, "hero_" + target + "_bust.png");
                        bust.Save(bp, ImageFormat.Png);
                        Console.WriteLine("Saved: " + bp + " (90x90)");
                    }
                }
            } else if (isHero) {
                BakeShadow(grid, 35.0, 71.5, 16.5, 3.0);
                string fn = (pose=="idle") ? ("hero_" + target + ".png") : ("hero_" + target + "_" + pose + ".png");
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
}
"@

Add-Type -TypeDefinition $csCode -ReferencedAssemblies System.Drawing
[SinistralSpriteConverter]::Convert($InputFile, $Target, $Pose, $ProjectRoot)
