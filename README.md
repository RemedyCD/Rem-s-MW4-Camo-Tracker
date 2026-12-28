# MW4 Camo Tracker

Track your camo challenges for every weapon in Call of Duty: Modern Warfare 4 (2026), across Multiplayer, DMZ and Warzone.

![The tracker's home page](docs/home.png)

- All 37 weapons with their Military, Special, Mastery and Prestige camos, plus War Spoils in DMZ
- The unlock challenge for each camo, which changes with the mode you pick
- Click a camo to color it in. Anything you needed to earn first is filled in too, and Undo takes it back
- Mastery camos, and other camos such as BlackCell, CDL and events
- Your progress stays on your own computer. No account needed

## Download

Get the latest version from this project's **Releases** page.

**Windows 10 or 11:** unzip it and open `MW4 Camo Tracker.exe`. The app isn't signed, so Windows may say it "protected your PC". Click **More info**, then **Run anyway**.

**Linux:** unpack it, right-click `mw4-camo-tracker` and choose **Run as a program**, or run `./mw4-camo-tracker` in a terminal. After the first run it is in your applications menu too. It should work on any desktop distro with Python 3.8 or newer and a web browser.

The app opens in its own window using Edge on Windows, or Chrome, Chromium, Brave, Edge or Vivaldi on Linux. With other browsers it opens in a normal tab. It works without internet. The welcome screen can add a desktop shortcut; keep the app in the same place afterwards so the shortcut still works.

## Where progress is saved

| System | Folder |
|---|---|
| Windows | `Saved Games\MW4 Camo Tracker` in your user folder |
| Linux | `~/.local/share/mw4-camo-tracker` |

Copy that folder to move your progress to another computer.

## Build it yourself

You need Windows and Python 3. The Windows app is compiled with the C# compiler that comes with Windows, so there is nothing else to install.

```
python app/build.py
python app/test.py exe
python app/test.py linux
```

The finished apps land in `dist/`. The page is in `src/`, its pictures and fonts are in `pics/` and `fonts/`, and the Windows and Linux programs that open it are in `app/`.

## Credits

Season 1 Reloaded update, checked in game December 24th, 2026. Camos are from Boss Services, gun images are from me. All assets and game art belong to Activision.

The Saira fonts are by Omnibus-Type, under the [SIL Open Font License](fonts/OFL.txt).

This is an unofficial fan project. It is not made or endorsed by Activision.
