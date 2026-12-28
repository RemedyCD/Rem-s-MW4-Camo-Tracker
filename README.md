# MW4 Camo Tracker

This is a Claude coded application that tracks your camo challenges for every weapon in Modern Warfare 4 (2026), across Multiplayer, DMZ and Warzone.

I used Claude Opus 5.6 to make this. I was tired of clicking on random websites to keep track of shit while I was grinding so I decided to make something that makes tracking camo progress easier. I found it to be pretty convenient so hopefully it helps you too!

It's not perfect, I'm always open to criticism and requests to change/update things!

**MAIN FEATURES**

![The tracker's home page](docs/home.png)

- Track all 37 camo challenges including Military, Special, Prestige and Mastery camos for all classes. This also includes War Spoils in DMZ.
  
- Click on a camo to mark it as unlocked. You can unlock a lot of camos at once, say you max out military camos, you can just click on the 8th camo to unlock all military camos for that weapon without having to click on them one by one. You can do the same thing for Mastery, Prestige and Blackcell camos.

- Can swap between Multiplayer, Warzone and DMZ special camo unlock requirements by clicking on the tabs in the top right.

- Includes unlock conditions for mentioned camos as well as Event Camos, Black Cell Challenges and Secret hidden camo challenges. I also added stuff like promotional camos and P2W camos (CDL) if you're obsessed with collecting all camos in game like I am.

- There's a percentage bar for all classes and extra camos which shows how close you are to completing all challenges within a class. When you click on a class, there are more in depth percentages that show off the amount of military, special and mastery camos have been completed.

- Upon first installation, offers an option for a desktop shortcut so you can access it easily.

- Works offline!... if you need that for some reason.

- No account or sign in required because I hate that shit.

And uhm duhhhh YEAH that's about it. more indepth stuff in the **Releases** Page

## Use it in your browser

**[Open the tracker](https://remedycd.github.io/Rem-s-MW4-Camo-Tracker/)**. There's nothing to download, and it works on Windows, Linux, Mac and phones.

In Chrome or Edge you can click **Install as an app** at the bottom of the home page to get your own window and icon. Once it's installed, it works offline too.

Your progress is kept in that browser, so clearing its site data erases it. Use **Save a backup** and **Load a backup** at the bottom of the home page to keep it safe, or to move it between the website and the app.

## Download

Download latest verison from **Releases**

**Windows 10 or 11:** unzip it and open `MW4 Camo Tracker.exe`. The app isn't signed, so Windows may say it "protected your PC". Click **More info**, then **Run anyway**. Working on how to stop the user from doing that.

**Linux:** unpack it, right-click `mw4-camo-tracker` and choose **Run as a program**, or run `./mw4-camo-tracker` in a terminal. After first run, it'll be in your applications. It should work on any desktop distro with Python 3.8 or newer and a web browser.

The app opens in its own window using Edge on Windows, or Chrome, Chromium, Brave, and Edge. Vivaldi on Linux.  The welcome screen can add a desktop shortcut; keep the app in the same place afterwards so the shortcut still works. (Working on changing this)

## Where progress is saved

| System | Folder |
|---|---|
| Windows | `Saved Games\MW4 Camo Tracker` in your user folder |
| Linux | `~/.local/share/mw4-camo-tracker` |
| Website | In your browser |

Copy that folder to move your progress to another computer.

## Are the downloads safe?

From the next release on, GitHub builds and tests the downloads straight from the code on this page, not on my computer. You can watch it happen in the **Actions** tab. Each release includes `SHA256SUMS.txt`, so you can check that your download wasn't changed.

If you have the [GitHub CLI](https://cli.github.com), this proves a download was built from this code:

```
gh attestation verify MW4.Camo.Tracker.-.Windows.zip --repo RemedyCD/Rem-s-MW4-Camo-Tracker
```

## Build it yourself

You need Windows and Python 3. The Windows app is compiled with the C# compiler that comes with Windows.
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
