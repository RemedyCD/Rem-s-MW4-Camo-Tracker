using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("MW4 Camo Tracker")]
[assembly: AssemblyProduct("MW4 Camo Tracker")]
[assembly: AssemblyVersion("1.0.0.0")]

static class Program
{
    const string Title = "MW4 Camo Tracker";
    const int MaxHeader = 32768;
    const int MaxBody = 65536;

    static readonly object Gate = new object();
    static readonly Assembly Self = Assembly.GetExecutingAssembly();
    static readonly HashSet<string> Files = new HashSet<string>(Self.GetManifestResourceNames());
    static readonly byte[] Empty = new byte[0];
    static readonly Dictionary<string, string> Types = new Dictionary<string, string>
    {
        { ".html", "text/html; charset=utf-8" },
        { ".css", "text/css; charset=utf-8" },
        { ".js", "text/javascript; charset=utf-8" },
        { ".png", "image/png" },
        { ".webp", "image/webp" },
        { ".woff2", "font/woff2" },
        { ".txt", "text/plain; charset=utf-8" },
    };

    static string folder;
    static string prefix;
    static int openWindows;
    static DateTime closeAfter = DateTime.UtcNow.AddSeconds(90);

    [STAThread]
    static int Main()
    {
        try
        {
            folder = Environment.GetEnvironmentVariable("MW4_CAMO_DATA")
                ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Saved Games", Title);
            Directory.CreateDirectory(folder);
            var note = Path.Combine(folder, "running.txt");
            using (var single = new Mutex(false, "MW4CamoTracker-" + Hash(folder.ToLowerInvariant())))
            {
                if (HandOver(single, note)) return 0;
                Run(note);
                single.ReleaseMutex();
            }
            return 0;
        }
        catch (Exception error)
        {
            MessageBox.Show("The tracker could not start.\n\n" + error.Message, Title);
            return 1;
        }
    }

    static bool HandOver(Mutex single, string note)
    {
        for (int attempt = 0; attempt < 40; attempt++)
        {
            if (Take(single)) return false;
            try
            {
                var url = File.ReadAllText(note).Trim();
                if (Responds(url))
                {
                    OpenWindow(url);
                    return true;
                }
            }
            catch (IOException) { }
            Thread.Sleep(250);
        }
        throw new Exception("Another copy is still closing. Try again in a moment.");
    }

    static bool Take(Mutex single)
    {
        try { return single.WaitOne(0); }
        catch (AbandonedMutexException) { return true; }
    }

    static void Run(string note)
    {
        prefix = "/" + RandomKey() + "/";
        var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        var url = "http://127.0.0.1:" + ((IPEndPoint)listener.LocalEndpoint).Port + prefix;
        File.WriteAllText(note, url);
        StartThread(() => Listen(listener));
        OpenWindow(url);
        while (!ShouldClose()) Thread.Sleep(500);
        listener.Stop();
        try { File.Delete(note); }
        catch (IOException) { }
    }

    static bool ShouldClose()
    {
        lock (Gate) return openWindows == 0 && DateTime.UtcNow > closeAfter;
    }

    static void StartThread(ThreadStart work)
    {
        new Thread(work) { IsBackground = true }.Start();
    }

    static string RandomKey()
    {
        var bytes = new byte[16];
        using (var random = RandomNumberGenerator.Create()) random.GetBytes(bytes);
        return BitConverter.ToString(bytes).Replace("-", "").ToLowerInvariant();
    }

    static string Hash(string text)
    {
        using (var sha = SHA256.Create()) return BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(text)), 0, 8);
    }

    static bool Responds(string url)
    {
        if (!url.StartsWith("http://127.0.0.1:")) return false;
        try
        {
            var request = (HttpWebRequest)WebRequest.Create(url + "ping");
            request.Timeout = 1500;
            request.Proxy = null;
            using (request.GetResponse()) return true;
        }
        catch (WebException) { return false; }
    }

    static void OpenWindow(string url)
    {
        if (Environment.GetEnvironmentVariable("MW4_CAMO_NOWINDOW") != null) return;
        var browser = FindBrowser("msedge.exe") ?? FindBrowser("chrome.exe") ?? FindBrowser("brave.exe");
        if (browser == null)
        {
            Process.Start(url);
            return;
        }
        var profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), Title, "window");
        var options = "--app=" + url + " --user-data-dir=\"" + profile + "\" --window-size=1500,960 --disk-cache-size=1048576"
            + " --no-first-run --no-default-browser-check --disable-sync --disable-extensions --disable-background-mode";
        Process.Start(new ProcessStartInfo(browser, options) { UseShellExecute = false });
    }

    static string FindBrowser(string name)
    {
        foreach (var root in new[] { Registry.CurrentUser, Registry.LocalMachine })
        {
            using (var key = root.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\" + name))
            {
                var path = key == null ? null : key.GetValue("") as string;
                if (path == null) continue;
                path = path.Trim('"');
                if (File.Exists(path)) return path;
            }
        }
        return null;
    }

    static bool IsObject(string json)
    {
        try { return new JavaScriptSerializer().DeserializeObject(json) is Dictionary<string, object>; }
        catch (Exception) { return false; }
    }

    static string LoadProgress()
    {
        var items = new List<string>();
        lock (Gate)
        {
            foreach (var file in Directory.GetFiles(folder, "*.json"))
            {
                var id = Path.GetFileNameWithoutExtension(file);
                if (!Regex.IsMatch(id, @"\A[a-z0-9-]{1,40}\z")) continue;
                var json = File.ReadAllText(file);
                if (!IsObject(json))
                {
                    if (!File.Exists(file + ".bak")) continue;
                    json = File.ReadAllText(file + ".bak");
                    if (!IsObject(json)) continue;
                }
                items.Add("\"" + id + "\":" + json);
            }
        }
        return "{" + string.Join(",", items) + "}";
    }

    static void SaveProgress(string id, string json)
    {
        var file = Path.Combine(folder, id + ".json");
        lock (Gate)
        {
            File.WriteAllText(file + ".new", json);
            if (File.Exists(file)) File.Replace(file + ".new", file, file + ".bak");
            else File.Move(file + ".new", file);
        }
    }

    static void Listen(TcpListener listener)
    {
        while (true)
        {
            TcpClient client;
            try { client = listener.AcceptTcpClient(); }
            catch (SocketException) { return; }
            catch (ObjectDisposedException) { return; }
            StartThread(() => Serve(client));
        }
    }

    static void Serve(TcpClient client)
    {
        try
        {
            using (client)
            {
                client.NoDelay = true;
                client.ReceiveTimeout = 10000;
                client.SendTimeout = 10000;
                var network = client.GetStream();
                using (var input = new BufferedStream(network, 8192)) Answer(input, network);
            }
        }
        catch (IOException) { }
        catch (SocketException) { }
        catch (ObjectDisposedException) { }
    }

    static void Answer(Stream input, Stream output)
    {
        var header = ReadHeader(input);
        if (header == null) return;
        var body = ReadBody(input, header);
        var request = header.Substring(0, header.IndexOf('\r')).Split(' ');
        if (request.Length < 2 || !request[1].StartsWith(prefix, StringComparison.Ordinal))
        {
            Send(output, "404 Not Found");
            return;
        }
        var path = request[1].Substring(prefix.Length);
        if (path == "") path = "index.html";
        if (request[0] == "POST" && path == "shortcut") Send(output, AddShortcut());
        else if (request[0] == "POST") Send(output, Receive(path, body));
        else if (path == "ping") Send(output, "200 OK");
        else if (path == "alive") StayOpen(output);
        else if (path == "data") Send(output, "200 OK", "application/json", Encoding.UTF8.GetBytes(LoadProgress()));
        else if (Files.Contains(path)) SendFile(output, path);
        else Send(output, "404 Not Found");
    }

    static string ReadHeader(Stream input)
    {
        var header = new StringBuilder(1024);
        int matched = 0;
        while (matched < 4)
        {
            int next = input.ReadByte();
            if (next < 0 || header.Length > MaxHeader) return null;
            header.Append((char)next);
            if (next == (matched % 2 == 0 ? '\r' : '\n')) matched++;
            else matched = next == '\r' ? 1 : 0;
        }
        return header.ToString();
    }

    static byte[] ReadBody(Stream input, string header)
    {
        var length = Regex.Match(header, @"\r\ncontent-length:\s*(\d{1,6})\r\n", RegexOptions.IgnoreCase);
        var body = new byte[length.Success ? int.Parse(length.Groups[1].Value) : 0];
        for (int read = 0; read < body.Length;)
        {
            int count = input.Read(body, read, body.Length - read);
            if (count <= 0) throw new IOException("Connection closed early");
            read += count;
        }
        return body;
    }

    static string Receive(string path, byte[] body)
    {
        var id = Regex.Match(path, @"\Adata/([a-z0-9-]{1,40})\z");
        if (!id.Success || body.Length > MaxBody) return "400 Bad Request";
        var json = Encoding.UTF8.GetString(body);
        if (!IsObject(json)) return "400 Bad Request";
        try { SaveProgress(id.Groups[1].Value, json); }
        catch (IOException) { return "500 Error"; }
        catch (UnauthorizedAccessException) { return "500 Error"; }
        return "200 OK";
    }

    static string AddShortcut()
    {
        var exe = Self.Location;
        if (exe.StartsWith(Path.GetTempPath(), StringComparison.OrdinalIgnoreCase)) return "409 Conflict";
        var desktop = Environment.GetEnvironmentVariable("MW4_CAMO_DESKTOP")
            ?? Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
        try
        {
            var link = (IShellLink)new ShellLink();
            link.SetPath(exe);
            link.SetWorkingDirectory(Path.GetDirectoryName(exe));
            link.SetDescription("Track Modern Warfare 4 camo challenges");
            ((IPersistFile)link).Save(Path.Combine(desktop, Title + ".lnk"), true);
            return "200 OK";
        }
        catch (COMException) { return "500 Error"; }
        catch (IOException) { return "500 Error"; }
        catch (UnauthorizedAccessException) { return "500 Error"; }
    }

    static void StayOpen(Stream output)
    {
        lock (Gate) openWindows++;
        try
        {
            var beat = Encoding.ASCII.GetBytes(":\n\n");
            var start = Encoding.ASCII.GetBytes("HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n");
            output.Write(start, 0, start.Length);
            while (true)
            {
                output.Write(beat, 0, beat.Length);
                Thread.Sleep(1000);
            }
        }
        finally
        {
            lock (Gate)
            {
                openWindows--;
                closeAfter = DateTime.UtcNow.AddSeconds(8);
            }
        }
    }

    static void SendFile(Stream output, string path)
    {
        using (var file = Self.GetManifestResourceStream(path))
        {
            SendHeader(output, "200 OK", Types[Path.GetExtension(path)], file.Length, path.StartsWith("pics/") ? "private, max-age=3600" : "no-store");
            file.CopyTo(output);
        }
    }

    static void Send(Stream output, string status, string type = "text/plain", byte[] body = null)
    {
        body = body ?? Empty;
        SendHeader(output, status, type, body.Length, "no-store");
        output.Write(body, 0, body.Length);
    }

    static void SendHeader(Stream output, string status, string type, long length, string cache)
    {
        var header = Encoding.ASCII.GetBytes("HTTP/1.1 " + status + "\r\nContent-Type: " + type + "\r\nContent-Length: " + length
            + "\r\nCache-Control: " + cache + "\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\nConnection: close\r\n\r\n");
        output.Write(header, 0, header.Length);
    }
}

[ComImport, Guid("00021401-0000-0000-C000-000000000046")]
class ShellLink { }

[ComImport, Guid("000214F9-0000-0000-C000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IShellLink
{
    void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder path, int length, IntPtr data, uint flags);
    void GetIDList(out IntPtr list);
    void SetIDList(IntPtr list);
    void GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder text, int length);
    void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string text);
    void GetWorkingDirectory([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder path, int length);
    void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string path);
    void GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder text, int length);
    void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string text);
    void GetHotkey(out short key);
    void SetHotkey(short key);
    void GetShowCmd(out int command);
    void SetShowCmd(int command);
    void GetIconLocation([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder path, int length, out int index);
    void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string path, int index);
    void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string path, uint reserved);
    void Resolve(IntPtr window, uint flags);
    void SetPath([MarshalAs(UnmanagedType.LPWStr)] string path);
}
