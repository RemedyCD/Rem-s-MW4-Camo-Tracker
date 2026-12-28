# MW4 Camo Tracker

hi everyone! over the past couple of days ive been messing with Claude Opus 5.6 and made a manual camo tracker for MW4. It's a Claude coded application that tracks your camo challenges for every weapon in Modern Warfare 4 (2026), across Multiplayer, DMZ and Warzone.

**DISCLAIMER: THIS IS NOT AN AUTOMATIC CAMO TRACKER. IT DOES NOT CONNECT TO MW4** and it doesn't track camos in real time. It is meant to act as an alternative to the camo tracking websites some people use.

[![Me going through the menus, sped up](docs/preview.webp)](docs/demo.mp4)

^ thats me going through the menu :3 (sped up). **[Click here for the full video](docs/demo.mp4)**

## Why I made this

I was tired of clicking on random websites to keep track of shit while I was grinding so I decided to make something that makes tracking camo progress easier.

When I would try to track camos via websites, I always found that unlock condition info was either inaccurate or just straight up wrong. I've also noticed that a lot of these unlock conditions for camo challenges and secret camos seem to have conflicting info as to how they are unlocked.

Got frustrated with the conflicting info and overall laziness of these websites and went in game and grabbed and confirmed every challenge for unlocking all camos between Modern Warfare 4, DMZ and Warzone.

Originally I started this as a little side project but once I realized how much it helped me, I figured it could help other people. I found it to be pretty convenient so hopefully it helps you too!

This is also my first GitHub project (and my first project ever) so it's not perfect. I'm always open to feedback, questions, criticism and requests to change/update things! If theres any issues, letting me know helps a lot!

I'll be updating it across all 6 seasons when new weapons get added.

## MAIN FEATURES

- Track camo challenges for all 37 weapons, including Military, Special, Prestige and Mastery camos for all classes. This also includes War Spoils in DMZ.

- Runs as an application so you don't have to use websites anymore. (Main reason I made this)

- Click on a camo to mark it as unlocked. You can unlock a lot of camos at once, say you max out military camos, you can just click on the 8th camo to unlock all military camos for that weapon without having to click on them one by one. You can do the same thing for Mastery and Prestige camos.

- Can swap between Multiplayer, Warzone and DMZ special camo unlock requirements by clicking on the tabs in the top right.

- Includes unlock conditions for mentioned camos as well as Event Camos, BlackCell Challenges and Secret hidden camo challenges. I also added stuff like promotional camos and P2W camos (CDL) if you're obsessed with collecting all camos in game like I am.

- There's a percentage bar for all classes and extra camos which shows how close you are to completing all challenges within a class. When you click on a class, there are more in depth percentages that show off the amount of military, special and mastery camos that have been completed.

- Upon first opening it, offers an option for a desktop shortcut so you can access it easily.

- You can save a backup of your progress and load it again, or move it to another computer.

- Works offline!... if you need that for some reason.

- No account or sign in required because I hate that shit.

And uhm duhhhh YEAH that's about it. more indepth stuff in the [**Releases**](https://github.com/RemedyCD/Rem-s-MW4-Camo-Tracker/releases) page.

## Screenshots

I hope the pictures I've included clearly convey what the tracker does!

**The home page, with all the classes and how close you are to finishing them**

![Home page with every weapon class and its percentage](docs/home.webp)

**Click on a class to see all the weapons in it**

![Assault rifles, with percentages for Mastery, Military and Special camos](docs/assault-rifles.webp)

**Click on a weapon to see all of its camos and how to unlock them**

![The Han 86 opened up, showing every camo and its challenge](docs/weapon-open.webp)

**The challenges change depending on the mode, here's the same weapon in all 3**

| Multiplayer | DMZ (with War Spoils) | Warzone |
|---|---|---|
| [![ZLR Talonhawk in Multiplayer](docs/melee-multiplayer.webp)](docs/melee-multiplayer.webp) | [![ZLR Talonhawk in DMZ](docs/melee-dmz.webp)](docs/melee-dmz.webp) | [![ZLR Talonhawk in Warzone](docs/melee-warzone.webp)](docs/melee-warzone.webp) |

**Mastery camos. Locked ones are grey, unlocked ones are in color**

| Locked | Unlocked |
|---|---|
| [![DMZ mastery camos, still locked](docs/mastery-dmz.webp)](docs/mastery-dmz.webp) | [![Warzone mastery camos, unlocked](docs/mastery-warzone.webp)](docs/mastery-warzone.webp) |

**Other camos, like BlackCell, CDL, Events and the secret ones**

![Other camos, with tabs for each kind](docs/other-camos.webp)

## Don't want to install an EXE?

Totally fair, some people are against installing EXEs on their computer, so I made an alternative option. **[Open the tracker in your browser](https://remedycd.github.io/Rem-s-MW4-Camo-Tracker/)**. Nothing to download, and it's the exact same tracker. Works on Windows, Linux, Mac and phones.

In Chrome or Edge you can click **Install as an app** at the bottom of the home page if you want it in its own window. Once you do that it works offline too.

Just know your progress is kept in that browser, so clearing its site data erases it. Use **Save a backup** and **Load a backup** at the bottom of the home page to keep it safe, or to move it between the browser and the application.

## Download

Download latest version from [**Releases**](https://github.com/RemedyCD/Rem-s-MW4-Camo-Tracker/releases)

**Windows 10 or 11:** unzip it and open `MW4 Camo Tracker.exe`. The app isn't signed, so Windows may say it "protected your PC". Click **More info**, then **Run anyway**. If you don't wanna do that, use the browser version above.

**Linux:** unpack it, right-click `mw4-camo-tracker` and choose **Run as a program**, or run `./mw4-camo-tracker` in a terminal. After first run, it'll be in your applications. It should work on any desktop distro with Python 3.8 or newer and a web browser.

The app opens in its own window using Edge on Windows, or Chrome, Chromium, Brave, Edge or Vivaldi on Linux. The welcome screen can add a desktop shortcut; keep the app in the same place afterwards so the shortcut still works. (Working on changing this)

## Is it safe?

The code is public, so you can look through all of it or build it yourself. The app doesn't connect to any websites or to the game. It just saves your progress to a folder on your computer.

Starting with the next release, GitHub builds and tests the downloads straight from the code on this page instead of me doing it on my computer. You can see it happen in the **Actions** tab. Each release will also have a `SHA256SUMS.txt`, so you can check that your download wasn't messed with.

If you have the [GitHub CLI](https://cli.github.com), this proves a download was built from this code:

```
gh attestation verify MW4.Camo.Tracker.-.Windows.zip --repo RemedyCD/Rem-s-MW4-Camo-Tracker
```

## Where progress is saved

| System | Folder |
|---|---|
| Windows | `Saved Games\MW4 Camo Tracker` in your user folder |
| Linux | `~/.local/share/mw4-camo-tracker` |
| Browser version | In your browser |

Copy that folder to move your progress to another computer, or just use **Save a backup**.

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
