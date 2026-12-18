@echo off
setlocal EnableExtensions
rem ====================================================================
rem  Brunchnine Points - floating 9/POINT button above the POS screen
rem  Windows 10 / 11, no install, no admin rights, no script host.
rem  This file is pure ASCII. The C# source sits at the very end of
rem  this file; it is extracted with findstr/more and compiled by the
rem  .NET Framework csc.exe that already ships with Windows.
rem ====================================================================

set "APPVER=20261211.2"
set "DIR=%LOCALAPPDATA%\BrunchNinePoints"
set "EXE=%DIR%\Brunch9Point.exe"
set "NEW=%DIR%\Brunch9Point.new.exe"
set "CS=%DIR%\Brunch9Point.cs"
set "VER=%DIR%\widget-version.txt"
set "LOG=%DIR%\compile.log"
set "TMPBAT=%TEMP%\b9_widget_embed.bat"

title Brunch Nine Point
if not exist "%DIR%" md "%DIR%" >nul 2>&1
if not exist "%DIR%" goto nodir

rem ---- 1) already built with this version? just run it ---------------
if not exist "%EXE%" goto build
set "OLDVER="
if exist "%VER%" for /f "usebackq delims=" %%V in ("%VER%") do set "OLDVER=%%V"
if /i "%OLDVER%"=="%APPVER%" goto run

:build
rem ---- 2) copy ourselves under an ASCII name in TEMP ----------------
copy /y "%~f0" "%TMPBAT%" >nul 2>&1
if not exist "%TMPBAT%" goto nocopy

rem ---- 3) take the C# source kept at the end of this file -----------
set "SRCLINE="
for /f "tokens=1 delims=:" %%L in ('findstr /n /b /c:":::B9CS_SOURCE_START" "%TMPBAT%"') do set "SRCLINE=%%L"
if not defined SRCLINE goto nosrc
more +%SRCLINE% "%TMPBAT%" > "%CS%"
if not exist "%CS%" goto nosrc

rem ---- 4) find the C# compiler that ships with Windows --------------
set "CSC=%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if exist "%CSC%" goto havecsc
set "CSC=%SystemRoot%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if exist "%CSC%" goto havecsc
goto nocsc

:havecsc
rem ---- 5) compile a native GUI program (winexe = no console window) --
taskkill /f /im Brunch9Point.exe >nul 2>&1
del /f /q "%NEW%" >nul 2>&1
echo Compiling the Brunch Nine point widget (first run only)...
"%CSC%" /nologo /target:winexe /optimize+ /out:"%NEW%" /r:System.dll,System.Windows.Forms.dll,System.Drawing.dll "%CS%" > "%LOG%" 2>&1
if not exist "%NEW%" goto cfail
del /f /q "%EXE%" >nul 2>&1
move /y "%NEW%" "%EXE%" >nul 2>&1
if exist "%NEW%" if exist "%EXE%" goto run
if not exist "%EXE%" goto cfail
>"%VER%" echo %APPVER%

:run
start "" "%EXE%"
exit /b 0

:nodir
echo.
echo  Could not create the folder: "%DIR%"
echo  Please check that this Windows account can write to it.
pause
exit /b 1

:nocopy
echo.
echo  Could not copy this file to the TEMP folder.
echo  Please save this .bat on the Desktop and run it again.
pause
exit /b 1

:nosrc
echo.
echo  The embedded widget program could not be read from this file.
echo  Please download the .bat again from https://brunch9.kr/points/
del /f /q "%CS%" >nul 2>&1
pause
exit /b 1

:nocsc
echo.
echo  .NET Framework 4.0 or later was not found on this PC.
echo  Install it from https://dotnet.microsoft.com/download/dotnet-framework
echo  and run this file again.
pause
exit /b 1

:cfail
echo.
echo  The widget program could not be compiled.
echo  Log file: "%LOG%"
echo.
type "%LOG%"
echo.
start "" notepad "%LOG%"
pause
exit /b 1
:::B9CS_SOURCE_START
// =====================================================================
//  Brunchnine Points - POS floating launcher (build 20261211.2)
//  A slim 68x34 gold-edged "9 POINT" pill that floats above the POS screen;
//  pressing it opens (or tucks away) the points window .../points/?admin=1&popup=1.
//  Sizing is pinned (AutoScaleMode.None + ClientSize + GraphicsUnit.Pixel) so
//  Windows DPI scaling cannot stretch the window or shift the drawn text.
//  Pure C# 4/5, WinForms + user32 P/Invoke. Compiled by the Windows built-in
//  csc.exe as a /target:winexe program: no script host, no encoded payload,
//  no admin rights and no installer are involved.
//  This file is pure ASCII - every Korean string is written as \uXXXX.
// =====================================================================
using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace BrunchninePoints
{
    internal static class Win32
    {
        public const int HwndTopmost = -1;
        public const int SwpNosize = 0x0001;
        public const int SwpNomove = 0x0002;
        public const int SwpNoactivate = 0x0010;
        public const int GwlExstyle = -20;
        public const int WsExToolwindow = 0x00000080;
        public const int SwHide = 0;
        public const int SwShow = 5;
        public const int SwRestore = 9;

        public delegate bool EnumProc(IntPtr hWnd, IntPtr lParam);

        [DllImport("user32.dll", SetLastError = true)]
        public static extern bool SetWindowPos(IntPtr hWnd, IntPtr after, int x, int y, int cx, int cy, int flags);

        [DllImport("user32.dll")]
        public static extern bool ShowWindow(IntPtr hWnd, int cmd);

        [DllImport("user32.dll")]
        public static extern bool IsWindow(IntPtr hWnd);

        [DllImport("user32.dll")]
        public static extern bool IsWindowVisible(IntPtr hWnd);

        [DllImport("user32.dll")]
        public static extern bool IsIconic(IntPtr hWnd);

        [DllImport("user32.dll")]
        public static extern bool SetForegroundWindow(IntPtr hWnd);

        [DllImport("user32.dll")]
        public static extern IntPtr GetForegroundWindow();

        [DllImport("user32.dll")]
        public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int max);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        public static extern int GetWindowTextLength(IntPtr hWnd);

        [DllImport("user32.dll")]
        public static extern bool EnumWindows(EnumProc cb, IntPtr lParam);

        [DllImport("user32.dll")]
        public static extern bool SetProcessDPIAware();

        [DllImport("user32.dll")]
        public static extern int GetWindowLong(IntPtr hWnd, int index);

        [DllImport("user32.dll")]
        public static extern int SetWindowLong(IntPtr hWnd, int index, int value);

        // Bring a window to the top without moving, resizing or activating it.
        public static void KeepOnTop(IntPtr h)
        {
            if (h == IntPtr.Zero)
            {
                return;
            }
            SetWindowPos(h, new IntPtr(HwndTopmost), 0, 0, 0, 0, SwpNosize | SwpNomove | SwpNoactivate);
        }

        // First visible window of chrome/msedge whose title contains one of the titles.
        public static IntPtr FindWindow(string[] titles, string[] procs)
        {
            IntPtr found = IntPtr.Zero;
            EnumWindows(delegate(IntPtr h, IntPtr param)
            {
                if (found != IntPtr.Zero)
                {
                    return false;
                }
                if (!IsWindowVisible(h))
                {
                    return true;
                }
                int len = GetWindowTextLength(h);
                if (len <= 0)
                {
                    return true;
                }
                StringBuilder sb = new StringBuilder(len + 2);
                GetWindowText(h, sb, sb.Capacity);
                string t = sb.ToString();
                bool match = false;
                for (int i = 0; i < titles.Length; i++)
                {
                    if (t.IndexOf(titles[i], StringComparison.OrdinalIgnoreCase) >= 0)
                    {
                        match = true;
                        break;
                    }
                }
                if (!match)
                {
                    return true;
                }
                uint pid;
                GetWindowThreadProcessId(h, out pid);
                try
                {
                    string pn = Process.GetProcessById((int)pid).ProcessName.ToLowerInvariant();
                    for (int i = 0; i < procs.Length; i++)
                    {
                        if (pn == procs[i])
                        {
                            found = h;
                            return false;
                        }
                    }
                }
                catch (Exception)
                {
                }
                return true;
            }, IntPtr.Zero);
            return found;
        }
    }

    internal sealed class Widget : Form
    {
        private const string Url = "https://brunch9.kr/points/?admin=1&popup=1";
        private const string HomeUrl = "https://brunch9.kr/points/?admin=1";
        private const int WinW = 412;
        private const int WinH = 662;
        private const int ButtonW = 68;
        private const int ButtonH = 34;
        private const int ButtonRadius = 10;
        private const string Caption = "\uBE0C\uB7F0\uCE58\uB098\uC778 \uD3EC\uC778\uD2B8";

        private readonly string stateDir;
        private readonly string stateFile;
        private readonly string profileDir;
        private readonly string browser;
        private readonly ToolTip tip;
        private readonly ContextMenuStrip menu;
        private ToolStripMenuItem miTop;
        private System.Windows.Forms.Timer ticker;

        private IntPtr appHwnd = IntPtr.Zero;
        private bool appShown = false;
        private bool pending = false;
        private bool keepTop = true;
        private bool dragging = false;
        private bool moved = false;
        private bool busy = false;
        private Point startPt = Point.Empty;
        private Point startLoc = Point.Empty;

        public Widget()
        {
            stateDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "BrunchNinePoints");
            stateFile = Path.Combine(stateDir, "button-pos.txt");
            profileDir = Path.Combine(stateDir, "chrome-profile");
            browser = FindBrowser();
            try
            {
                if (!Directory.Exists(stateDir))
                {
                    Directory.CreateDirectory(stateDir);
                }
            }
            catch (Exception)
            {
            }

            // ---- the floating button itself ----
            Text = Caption;
            FormBorderStyle = FormBorderStyle.None;
            StartPosition = FormStartPosition.Manual;
            ShowInTaskbar = false;
            TopMost = true;
            // No WinForms auto scaling: the pill keeps its exact pixel size and
            // its drawing is laid out from ClientSize, so a 125 / 150 / 200 %
            // display cannot stretch it or push the text off centre.
            AutoScaleMode = AutoScaleMode.None;
            BackColor = Color.FromArgb(29, 78, 90);
            ClientSize = new Size(ButtonW, ButtonH);
            MinimumSize = new Size(ButtonW, ButtonH);
            MaximumSize = new Size(ButtonW, ButtonH);
            Cursor = Cursors.Hand;
            SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint
                | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw, true);
            DoubleBuffered = true;
            ApplyShape();

            tip = new ToolTip();
            tip.SetToolTip(this, "\uB204\uB974\uBA74 \uC801\uB9BD \uCC3D\uC774 \uC5F4\uB9BD\uB2C8\uB2E4 / \uC811\uD799\uB2C8\uB2E4.\r\n\uC6B0\uD074\uB9AD = \uBA54\uB274(\uC885\uB8CC)");

            // ---- right click menu ----
            menu = new ContextMenuStrip();

            ToolStripMenuItem miToggle = new ToolStripMenuItem("\uC801\uB9BD \uCC3D \uC5F4\uAE30 / \uC811\uAE30");
            miToggle.Click += delegate { ToggleApp(); };
            menu.Items.Add(miToggle);

            miTop = new ToolStripMenuItem("\uD56D\uC0C1 \uC704\uC5D0 \uACE0\uC815");
            miTop.CheckOnClick = true;
            miTop.Checked = true;
            miTop.Click += delegate
            {
                keepTop = miTop.Checked;
                TopMost = miTop.Checked;
            };
            menu.Items.Add(miTop);

            ToolStripMenuItem miHome = new ToolStripMenuItem("\uAD00\uB9AC\uC790 \uC804\uCCB4 \uD654\uBA74 \uC5F4\uAE30");
            miHome.Click += delegate
            {
                try
                {
                    Process.Start(HomeUrl);
                }
                catch (Exception ex)
                {
                    MessageBox.Show("\uBE0C\uB77C\uC6B0\uC800\uB97C \uC5F4\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.\r\n" + ex.Message, Caption, MessageBoxButtons.OK, MessageBoxIcon.Error);
                }
            };
            menu.Items.Add(miHome);

            ToolStripMenuItem miReset = new ToolStripMenuItem("\uBC84\uD2BC \uC704\uCE58 \uCC98\uC74C\uC73C\uB85C");
            miReset.Click += delegate
            {
                Location = DefaultPosition();
                SavePos();
            };
            menu.Items.Add(miReset);

            menu.Items.Add(new ToolStripSeparator());

            ToolStripMenuItem miExit = new ToolStripMenuItem("\uC885\uB8CC");
            miExit.Click += delegate { Close(); };
            menu.Items.Add(miExit);

            ContextMenuStrip = menu;

            // ---- where the button sits ----
            Point? saved = LoadPos();
            if (saved.HasValue)
            {
                Location = FitToScreen(saved.Value, Screen.PrimaryScreen.WorkingArea);
            }
            else
            {
                Location = DefaultPosition();
            }

            // ---- keep me (and the points window) on top of the POS ----
            ticker = new System.Windows.Forms.Timer();
            ticker.Interval = 1500;
            ticker.Tick += delegate { OnTick(); };
            ticker.Start();

            Shown += delegate { OnFirstShow(); };
            FormClosed += delegate { ticker.Stop(); };
        }

        private static GraphicsPath RoundRect(RectangleF r, float radius)
        {
            float d = radius * 2f;
            if (d > r.Width)
            {
                d = r.Width;
            }
            if (d > r.Height)
            {
                d = r.Height;
            }
            GraphicsPath path = new GraphicsPath();
            path.AddArc(r.X, r.Y, d, d, 180f, 90f);
            path.AddArc(r.Right - d, r.Y, d, d, 270f, 90f);
            path.AddArc(r.Right - d, r.Bottom - d, d, d, 0f, 90f);
            path.AddArc(r.X, r.Bottom - d, d, d, 90f, 90f);
            path.CloseFigure();
            return path;
        }

        // Clip the window to the pill so the corners let the POS show through.
        private void ApplyShape()
        {
            int cw = ClientSize.Width;
            int ch = ClientSize.Height;
            if (cw < 8 || ch < 8)
            {
                return;
            }
            using (GraphicsPath path = RoundRect(new RectangleF(0f, 0f, cw, ch), ButtonRadius))
            {
                Region old = this.Region;
                this.Region = new Region(path);
                if (old != null)
                {
                    old.Dispose();
                }
            }
        }

        protected override void OnSizeChanged(EventArgs e)
        {
            base.OnSizeChanged(e);
            ApplyShape();
        }

        private static string FindBrowser()
        {
            string[] roots = new string[]
            {
                Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
                Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData)
            };
            string[] rels = new string[]
            {
                "Google\\Chrome\\Application\\chrome.exe",
                "Microsoft\\Edge\\Application\\msedge.exe"
            };
            for (int i = 0; i < rels.Length; i++)
            {
                for (int j = 0; j < roots.Length; j++)
                {
                    if (roots[j] == null || roots[j].Length == 0)
                    {
                        continue;
                    }
                    string cand = Path.Combine(roots[j], rels[i]);
                    try
                    {
                        if (File.Exists(cand))
                        {
                            return cand;
                        }
                    }
                    catch (Exception)
                    {
                    }
                }
            }
            return "";
        }

        // ---- button look ----
        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            try
            {
                int ex = Win32.GetWindowLong(Handle, Win32.GwlExstyle);
                Win32.SetWindowLong(Handle, Win32.GwlExstyle, ex | Win32.WsExToolwindow);
            }
            catch (Exception)
            {
            }
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            base.OnPaint(e);
            Graphics g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;

            float w = (float)ClientSize.Width;
            float h = (float)ClientSize.Height;
            if (w < 12f || h < 10f)
            {
                return;
            }

            // Body: deep emerald-teal gradient running 45 degrees down-right.
            float inset = 0.75f;
            RectangleF body = new RectangleF(inset, inset, w - inset * 2f, h - inset * 2f);
            using (GraphicsPath pill = RoundRect(body, ButtonRadius))
            {
                using (LinearGradientBrush fill = new LinearGradientBrush(
                    new RectangleF(0f, 0f, w, h),
                    Color.FromArgb(29, 78, 90),
                    Color.FromArgb(35, 93, 107),
                    45f))
                {
                    g.FillPath(fill, pill);
                }

                // 1.5 px champagne gold frame, drawn inside the body path.
                using (Pen edge = new Pen(Color.FromArgb(212, 180, 117), 1.5f))
                {
                    edge.LineJoin = LineJoin.Round;
                    g.DrawPath(edge, pill);
                }
            }

            // Gentle inner highlight along the top edge - the "glass" line.
            using (GraphicsPath glow = RoundRect(
                new RectangleF(2.25f, 2.25f, w - 4.5f, h - 4.5f),
                Math.Max(2f, ButtonRadius - 1.5f)))
            using (Pen hairline = new Pen(Color.FromArgb(46, 255, 248, 232), 1f))
            {
                g.SetClip(new RectangleF(0f, 0f, w, h * 0.55f));
                g.DrawPath(hairline, glow);
                g.ResetClip();
            }

            DrawBadge(g, w, h);
            DrawWord(g, w, h);
        }

        // Gold coin with the brand digit, left side of the pill.
        private void DrawBadge(Graphics g, float w, float h)
        {
            float d = 17f;
            float cx = 4.5f + d * 0.5f;
            float cy = h * 0.5f;
            RectangleF coin = new RectangleF(cx - d * 0.5f, cy - d * 0.5f, d, d);

            using (LinearGradientBrush gold = new LinearGradientBrush(
                new RectangleF(coin.X, coin.Y, d, d),
                Color.FromArgb(249, 233, 194),
                Color.FromArgb(196, 154, 88),
                90f))
            {
                g.FillEllipse(gold, coin);
            }
            using (Pen ring = new Pen(Color.FromArgb(120, 255, 250, 238), 1f))
            {
                g.DrawEllipse(ring, new RectangleF(coin.X + 0.5f, coin.Y + 0.5f, d - 1f, d - 1f));
            }

            Font f = new Font("Segoe UI", 11.5f, FontStyle.Bold, GraphicsUnit.Pixel);
            SolidBrush ink = new SolidBrush(Color.FromArgb(19, 52, 60));
            StringFormat fmt = new StringFormat();
            try
            {
                fmt.Alignment = StringAlignment.Center;
                fmt.LineAlignment = StringAlignment.Center;
                // +0.5 px optical nudge: line boxes carry descender space.
                g.DrawString("9", f, ink, new RectangleF(coin.X, coin.Y + 0.5f, d, d), fmt);
            }
            finally
            {
                f.Dispose();
                ink.Dispose();
                fmt.Dispose();
            }
        }

        // "POINT" in champagne cream, letter-spaced and centred in the right half.
        private void DrawWord(Graphics g, float w, float h)
        {
            string word = "POINT";
            float left = 24f;
            float right = w - 4.5f;
            float span = right - left;
            if (span < 12f)
            {
                return;
            }

            int n = word.Length;
            Font f = new Font("Segoe UI", 9f, FontStyle.Bold, GraphicsUnit.Pixel);
            StringFormat fmt = new StringFormat(StringFormat.GenericTypographic);
            SolidBrush cream = new SolidBrush(Color.FromArgb(243, 233, 212));
            float[] cw = new float[n];
            try
            {
                fmt.Alignment = StringAlignment.Near;
                fmt.LineAlignment = StringAlignment.Center;
                fmt.FormatFlags = StringFormatFlags.NoWrap | StringFormatFlags.NoClip;

                float sum = 0f;
                int i;
                for (i = 0; i < n; i++)
                {
                    cw[i] = g.MeasureString(word.Substring(i, 1), f, PointF.Empty, fmt).Width;
                    sum += cw[i];
                }

                // Spread the letters evenly over the free width, within taste limits.
                float gap = 0.9f;
                if (n > 1)
                {
                    gap = (span - sum) / (float)(n - 1);
                }
                if (gap > 1.4f)
                {
                    gap = 1.4f;
                }
                if (gap < 0.35f)
                {
                    gap = 0.35f;
                }

                float total = sum + gap * (float)(n - 1);
                float x = left + (span - total) * 0.5f;
                for (i = 0; i < n; i++)
                {
                    g.DrawString(word.Substring(i, 1), f, cream,
                        new RectangleF(x, 0f, cw[i] + 4f, h), fmt);
                    x += cw[i] + gap;
                }
            }
            finally
            {
                f.Dispose();
                cream.Dispose();
                fmt.Dispose();
            }
        }

        // ---- drag to move, click to open/close ----
        protected override void OnMouseDown(MouseEventArgs e)
        {
            base.OnMouseDown(e);
            if (e.Button == MouseButtons.Left)
            {
                dragging = true;
                moved = false;
                startPt = Cursor.Position;
                startLoc = Location;
            }
        }

        protected override void OnMouseMove(MouseEventArgs e)
        {
            base.OnMouseMove(e);
            if (!dragging)
            {
                return;
            }
            Point p = Cursor.Position;
            int dx = p.X - startPt.X;
            int dy = p.Y - startPt.Y;
            if (Math.Abs(dx) > 3 || Math.Abs(dy) > 3)
            {
                moved = true;
            }
            if (moved)
            {
                Location = new Point(startLoc.X + dx, startLoc.Y + dy);
            }
        }

        protected override void OnMouseUp(MouseEventArgs e)
        {
            base.OnMouseUp(e);
            if (e.Button == MouseButtons.Left)
            {
                bool wasDrag = moved;
                dragging = false;
                if (wasDrag)
                {
                    SavePos();
                }
                else
                {
                    ToggleApp();
                }
            }
        }

        // ---- button position file ----
        // Top right of the screen, just left of the KPOS close button: the date
        // row stays readable and no menu cell is covered.
        private Point DefaultPosition()
        {
            Rectangle wa = Screen.PrimaryScreen.WorkingArea;
            return FitToScreen(new Point(wa.Right - 150, wa.Top + 14), wa);
        }

        private Point FitToScreen(Point pos, Rectangle wa)
        {
            if (pos.X < wa.Left + 2)
            {
                pos.X = wa.Left + 2;
            }
            if (pos.Y < wa.Top + 2)
            {
                pos.Y = wa.Top + 2;
            }
            if (pos.X + Width > wa.Right - 2)
            {
                pos.X = wa.Right - Width - 2;
            }
            if (pos.Y + Height > wa.Bottom - 2)
            {
                pos.Y = wa.Bottom - Height - 2;
            }
            return pos;
        }

        private void SavePos()
        {
            try
            {
                File.WriteAllText(stateFile, string.Format("{0},{1}", Left, Top));
            }
            catch (Exception)
            {
            }
        }

        private Point? LoadPos()
        {
            try
            {
                if (!File.Exists(stateFile))
                {
                    return null;
                }
                string[] v = File.ReadAllText(stateFile).Trim().Split(',');
                if (v.Length < 2)
                {
                    return null;
                }
                int x;
                int y;
                if (int.TryParse(v[0], out x) && int.TryParse(v[1], out y))
                {
                    return new Point(x, y);
                }
            }
            catch (Exception)
            {
            }
            return null;
        }

        // ---- the points window ----
        private IntPtr GetAppWindow()
        {
            if (appHwnd != IntPtr.Zero && Win32.IsWindow(appHwnd))
            {
                return appHwnd;
            }
            appHwnd = IntPtr.Zero;
            IntPtr h = Win32.FindWindow(
                new string[] { "\uBE0C\uB7F0\uCE58\uB098\uC778 \uD3EC\uC778\uD2B8 \u00B7 POS", "brunch9" },
                new string[] { "chrome", "msedge" });
            if (h != IntPtr.Zero)
            {
                appHwnd = h;
            }
            return appHwnd;
        }

        private void StartApp()
        {
            if (browser.Length == 0)
            {
                MessageBox.Show(
                    "Chrome \uB610\uB294 Edge\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4.\r\n\uD06C\uB86C(chrome.google.com)\uC744 \uC124\uCE58\uD55C \uB4A4 \uB2E4\uC2DC \uB20C\uB7EC \uC8FC\uC138\uC694.",
                    Caption, MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }
            Rectangle wa = Screen.PrimaryScreen.WorkingArea;
            // Sit just beside the floating button so it never covers the PIN keypad.
            int x = Math.Max(0, wa.Right - WinW - 100);
            int y = Math.Max(0, wa.Top + 30);
            string q = ((char)34).ToString();
            string argLine = "--app=" + q + Url + q
                + " --window-size=" + WinW + "," + WinH
                + " --window-position=" + x + "," + y
                + " --user-data-dir=" + q + profileDir + q
                + " --no-first-run --no-default-browser-check --disable-sync --disable-features=Translate";
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo();
                psi.FileName = browser;
                psi.Arguments = argLine;
                psi.UseShellExecute = false;
                psi.WorkingDirectory = Path.GetDirectoryName(browser);
                Process.Start(psi);
            }
            catch (Exception ex)
            {
                MessageBox.Show("\uBE0C\uB77C\uC6B0\uC800\uB97C \uC5F4\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.\r\n" + ex.Message,
                    Caption, MessageBoxButtons.OK, MessageBoxIcon.Error);
                return;
            }
            pending = true;
            appShown = true;
        }

        private void ShowApp()
        {
            IntPtr h = GetAppWindow();
            if (h == IntPtr.Zero)
            {
                StartApp();
                return;
            }
            if (Win32.IsIconic(h))
            {
                Win32.ShowWindow(h, Win32.SwRestore);
            }
            else
            {
                Win32.ShowWindow(h, Win32.SwShow);
            }
            Win32.KeepOnTop(h);
            Win32.SetForegroundWindow(h);
            appShown = true;
        }

        private void ToggleApp()
        {
            if (busy)
            {
                return;
            }
            busy = true;
            try
            {
                IntPtr h = GetAppWindow();
                if (h == IntPtr.Zero)
                {
                    StartApp();
                    return;
                }
                if (appShown && Win32.IsWindowVisible(h))
                {
                    // Hide it so the POS screen underneath is usable again.
                    Win32.ShowWindow(h, Win32.SwHide);
                    appShown = false;
                }
                else
                {
                    ShowApp();
                }
            }
            finally
            {
                busy = false;
            }
        }

        private void OnFirstShow()
        {
            // Open the points window together with the button, unless it is already up.
            IntPtr h = GetAppWindow();
            if (h == IntPtr.Zero)
            {
                StartApp();
            }
            else
            {
                appShown = true;
                ShowApp();
            }
        }

        private void OnTick()
        {
            if (pending)
            {
                IntPtr hp = GetAppWindow();
                if (hp != IntPtr.Zero)
                {
                    if (keepTop)
                    {
                        Win32.KeepOnTop(hp);
                    }
                    Win32.SetForegroundWindow(hp);
                    pending = false;
                }
            }
            if (keepTop && appShown)
            {
                IntPtr h = GetAppWindow();
                if (h != IntPtr.Zero && Win32.IsWindowVisible(h))
                {
                    Win32.KeepOnTop(h);
                }
            }
            if (keepTop)
            {
                if (!TopMost)
                {
                    TopMost = true;
                }
                Win32.KeepOnTop(Handle);
            }
        }
    }

    internal static class Program
    {
        [STAThread]
        private static void Main()
        {
            // One widget per Windows session.
            Mutex mutex = null;
            bool owned = false;
            try
            {
                mutex = new Mutex(true, "Local\\BrunchninePointsNativeWidget", out owned);
            }
            catch (Exception)
            {
                owned = true;
            }
            if (!owned)
            {
                return;
            }

            try
            {
                Win32.SetProcessDPIAware();
            }
            catch (Exception)
            {
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            try
            {
                Application.Run(new Widget());
            }
            catch (Exception ex)
            {
                MessageBox.Show(ex.Message, "\uBE0C\uB7F0\uCE58\uB098\uC778 \uD3EC\uC778\uD2B8", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
            finally
            {
                if (mutex != null)
                {
                    try
                    {
                        mutex.ReleaseMutex();
                    }
                    catch (Exception)
                    {
                    }
                    try
                    {
                        mutex.Close();
                    }
                    catch (Exception)
                    {
                    }
                }
            }
        }
    }
}
