---
title: "What's under VLC's Santa Hat?"
date: 2026-12-28T09:30:00+05:30
description: "Tracing how VLC puts a Santa hat on its traffic cone, uncovering a Coca-Cola joke, a Konami Code snowstorm, a VLC 4 twist, and a hidden Kill Bill easter egg."
tags: ["programming", "c++", "vim"]
ogimage: "vlc-santa-hat/vlcKonami.webp"
discuss_url: "https://news.ycombinator.com/item?id=51081645"
lobsters_url: "https://lobste.rs/s/i7fvar"
---

'Tis that time of the year: everyone is out burning leftover vacation days (forcing companies into a change freeze), the {{<a_blank title="Geminids meteor shower" url="https://science.nasa.gov/solar-system/meteors-meteorites/geminids/">}} has peaked, and VLC media player has spawned a Christmas hat.

This time last year, I spent three months working on [Reversing YouTube's "Most Replayed" Graph]({{< relref "blog/reversing-most-replayed.md" >}}), and it paid off by landing on the front page of Hacker News ({{<a_blank title="read the HN discussion" url="https://news.ycombinator.com/item?id=46642173">}}). This year's target is VLC's Santa hat, though I'm on a tighter clock, since Christmas doesn't stick around forever and I'd love to ship this before the hat vanishes. Two holiday deep dives in, and I'm dangerously close to starting an `advent-of-reversing` tag.

![VLC media player showing its traffic cone logo wearing a red-and-white Santa hat.](vlc-santa-hat/vlc.webp)

That hat has been a December fixture for me since childhood. I can't even remember how VLC ended up on my PC. Probably from one of those "101 Software in 1" DVDs, or a friend quietly sliding `vlc-win32.exe` onto a USB stick along with a folder of movies. What I _do_ remember is the first time the hat showed up: I genuinely thought my computer had caught a Christmas-themed trojan.

Years later, it's finally time to peek under it. The goal is simple: dig into a codebase older than me and figure out whether the hat is just a lone `if` statement at startup, or if there's more hiding underneath. And don't let "older than me" intimidate you: I've never worked professionally on a production C++ codebase either, yet a bit of curious poking got me there. Follow along, or better yet, try hunting it down yourself first and see how your route compares to mine.

## How we'll explore

There's no shortage of ways to explore a repo: GitHub's web <abbr title="User Interface">UI</abbr>, a full-blown IDE, a <abbr title="Graphical User Interface">GUI</abbr> editor, or straight from the <abbr title="Command Line Interface">CLI</abbr>. Every route ends with reading code, but the CLI forces you to think a little more programmatically as you follow each clue. (Yes, you could also ask an LLM and get the answer in five seconds, but where's the fun in that?)

Prior to cloning, I was just curious. VLC's repo was at 113,861 commits at the time of writing, so I went in and tried to click my way back to commit #1 on GitHub. The calendar picker on GitHub would only go back to `2005-04-07`, so I did a quick mental binary search in the URL bar (going back in years and months by setting `since=` and `until=`) until I hit {{<a_blank title="VLC's August 1999 commits on GitHub" url="https://github.com/videolan/vlc/commits/master/?since=1999-08-01&until=1999-09-01">}}. There it was, the first commit: "Initial revision" by Michel Kaempf on August 8th 1999. The fact that it's called a "revision" rather than a "commit" is a very strong hint that there's even more history prior to Git.

> **Update**: Good catch from {{<a_blank title="exmadscientist" url="https://news.ycombinator.com/item?id=51128331">}}! I over-read the word "revision." Git wasn't released until <time>April 7, 2005</time> (which is also why GitHub's calendar picker stops right on `2005-04-07`). Older VCS tools like CVS called commits "revisions." So "Initial revision" is simply the actual start of the repository's VCS history rather than a sign of missing pre-Git commits.

![GitHub's commit history calendar widget capped at April 7, 2005.](vlc-santa-hat/calendar.webp "GitHub's calendar picker cuts off at April 7th 2005.")

![Screenshot of VLC's earliest visible commit on GitHub, titled 'Initial revision' by Michel Kaempf on August 8, 1999.](vlc-santa-hat/initialCommit.webp "VLC's earliest commit on GitHub, titled 'Initial revision', dated August 8, 1999.")

Our first step is cloning the repository, and _how_ we clone a 27-year-old project matters. A plain `git clone` drags down decades of commit history, branches, and tags, which is slow to download and heavy on disk. Since we only want to read the code, we can clone just the latest snapshot with no history: a **shallow clone**.

Below you'll see my terminal sessions embedded using one of my favorite tools, {{<a_blank title="asciinema" url="https://asciinema.org">}}. These aren't videos, you can actually pause them, select the text and copy commands straight out of the player. Where useful I've added in some markers to help with navigation. If you're reading this on a phone I'd recommend switching to landscape and using fullscreen.

> **Following along?** Add `--revision=d7fd5d864e1f8b258a40bc9387b2ad8b50dd36f0` to your `git clone` so you get the exact commit used here. By the time you've read this VLC's `master` branch will have moved on and the line numbers may not match up any more.

{{< asciinema src="vlc-santa-hat/01-clone.cast" poster="npt:5" controls="true" caption="Shallow clone of `master`, then a disk usage check (`du -sh`: `-s` to summarize, `-h` for human readable sizes) and a compact `git log --oneline`." >}}

Even as a shallow clone it downloaded 29.32 MiB over the wire and once unpacked, `du -sh` reports `200M`! Can't help but be impressed by that ~7x compression (that'd make a great post for another day). And as `git log --oneline` shows there's just a single commit with all the prior history squashed into it: a _grafted_ commit.

> If you noticed the custom prompt, I gave `PS1` (Prompt String 1) a little touch so the terminal feels like it's living inside the blog: `blog-url @ \w`, where `\w` is the current working directory. I built it with {{<a_blank title="Bash Prompt Generator" url="https://bash-prompt-generator.org/">}}, so feel free to have a look if you want to refresh your own. Mine looks like this:
>
> ```bash
> PS1='\[\033[0;32m\]https://priyavr.at/blog/vlc-santa-hat/ \[\033[0;36m\]@ \w\n\[\033[0;32m\]└─ $\[\033[0;32m\] ▶\[\033[0m\] '
> ```

## Hunting for the Christmas cone

When stepping into an unfamiliar repo blind, I like searching **specific to generic**. Start with an obvious filename guess (`christmas`, `x-mas`, `xmas`, `santa`): if luck cooperates, you're there in one command; if not, widen the net toward common asset directories (`assets/`, `resources/`, `res/`) or generic folders like `images/` and `icons/`. Sure, it's educated guessing. The textbook alternative is learning the UI framework ({{<a_blank title="Qt" url="https://en.wikipedia.org/wiki/Qt_(software)">}}), compiling VLC locally, and setting breakpoints in a debugger. That's the _cute_ way of doing it.

Let's try guessing first.

{{< asciinema src="vlc-santa-hat/02-find-xmas.cast" poster="npt:5" speed="2" caption="Find the files in the current directory using `-iname` (for case insensitive matching) and `-o` (for logical OR)." >}}

Luck was with us! We immediately found `vlc-xmas` in `share/icons/` in a number of sizes (plus `VLC-Xmas.icns` under `modules/gui/macosx/` for macOS), probably for different screen resolutions or different spots in the UI. It's worth noting that VLC's asset folder (`share/icons/`) didn't actually match any of the 'obvious' ones that we'd been expecting.

Next, let's see which files reference `"vlc-xmas"` using {{<a_blank title="grep" url="https://www.man7.org/linux/man-pages/man1/grep.1.html">}}.

> For the `grep` sessions, I've simply reduced the font size a bit so that each result fits on a single line rather than wrapping into an unreadable mess. If the text looks too small then feel free to switch to fullscreen.

{{< asciinema src="vlc-santa-hat/03-grep-xmas.cast" poster="npt:3" caption="Running a recursive `grep` for \"vlc-xmas\". Look at the output all dressed up in Christmas colors, what are the odds?<br>(I may have nudged those odds by adding `alias grep='grep --color=auto'` to my `.bashrc`.)" >}}

Of the 7 matches, 3 are in `share/Makefile.am` which we can safely ignore as that's only used for build and package VLC. Of the other 4, two are in `assets.qrc` (declaring relative paths to the icon files) and two are in `qt.cpp` and `systray.cpp`. Let's open `assets.qrc` first.

{{< asciinema src="vlc-santa-hat/04-assets-qrc.cast" poster="npt:1" keystroke="true" caption="Opening `assets.qrc` in Vim at line 7, mapping `share/icons/` paths to resource aliases." >}}

> I'm using Vim because it plays nicely with asciinema, and because in the age of agentic coding it's very much a lost art form. Might just be a case of seeing it in action will get a few younger folk interested in giving it a go. I've enabled keystroke overlays for the Vim sessions if you're curious, though you don't need to follow the keystrokes themselves. Just watch where I navigate and what I highlight, and use whatever editor you prefer.

`assets.qrc` maps relative file paths on disk to short resource aliases like `vlc128-xmas.png` (basically bundling the images into the compiled application). That alias will probably show up again, so let's check our next hit in `qt.cpp` at line 1286.

{{< asciinema src="vlc-santa-hat/05-qt-cpp.cast" poster="npt:9" keystroke="true" caption="Opening `qt.cpp` at line 1286 in Vim to have a look at the startup icon swap." >}}

There it is: the exact spot where VLC swaps the window icon at startup! And right alongside it, we picked up two great clues:

- Our alias came right back as `QIcon( ":/logo/vlc128-xmas.png" )`, matching `<qresource prefix="/logo">` on line 2 of `assets.qrc`.
- A brand-new constant `QT_XMAS_JOKE_DAY` that should take us to every other location where this Easter egg exists.

Let's search for `QT_XMAS_JOKE_DAY` next.

> I kept typing `vim +<line> -c "set cursorline" <filename>`, so I wrapped it in a tiny `.bashrc` helper:
>
> ```bash
> viml() {
>   vim +"$2" -c "normal! zz" -c "set cursorline" "$1"
> }
> ```
>
> The extra `"normal! zz"` centers the target line vertically on screen. I can now jump straight to a line with `viml <filename> <line>`.

{{< asciinema src="vlc-santa-hat/06-xmas-day.cast" poster="npt:7" keystroke="true" caption="Grepping `QT_XMAS_JOKE_DAY` (3 hits) and having a look at its definition in `qt.hpp` at line 157." >}}

The comment right above `#define QT_XMAS_JOKE_DAY 354` has a wonderfully dry caveat: _"Note this icon doesn't represent an endorsment of Coca-Cola company."_ It's a nod to {{<a_blank title="Coca-Cola's famous 1930s Christmas ad campaigns" url="https://www.coca-colacompany.com/about-us/history/haddon-sundblom-and-the-coca-cola-santas">}}, featuring Haddon Sundblom's Santa, which popularized and standardized the red-and-white look (though Santa predates Coke by decades, as noted in the 2007 BBC News Magazine piece {{<a_blank title="Did Coke really turn Santa red and white?" url="http://news.bbc.co.uk/1/hi/magazine/7152054.stm">}}). Slapping a red-and-white hat onto VLC's orange cone earned a mock corporate-lawyer disclaimer.

More importantly `grep` only gave us 3 hits: `qt.cpp` (which we just read), the definition in `qt.hpp`, and one more file we haven't opened yet: `mainctx.cpp`. Let's have a look at that.

{{< asciinema src="vlc-santa-hat/07-use-xmas-def.cast" poster="npt:7" keystroke="true" caption="Opening `mainctx.cpp` at line 1110 to see how `QT_XMAS_JOKE_DAY` is wrapped in `useXmasCone()`." >}}

Nice, we've found a utility method `useXmasCone()` which is very likely to be used in various places around the UI. Let's run the same `grep` on `useXmasCone`.

{{< asciinema src="vlc-santa-hat/08-grep-use-xmas.cast" poster="npt:3" caption="Grepping for `useXmasCone` (8 hits across 7 files)." >}}

Eight hits sound worse than they are: one is the definition in `mainctx.cpp` we just read, one is its header declaration in `mainctx.hpp`, and `BannerCone.qml` appears twice. That leaves just 5 files to inspect: `systray.cpp` and 4 QML files.

If QML is new to you (it was to me), think of it as Qt's declarative markup for UIs: you describe layouts, property bindings, animations, and event handlers, and the QML engine turns them into live widgets at runtime.

Let's peek at all 5 files, starting with `systray.cpp`.

{{< asciinema src="vlc-santa-hat/09-use-xmas-files.cast" poster="npt:55" keystroke="true" controls="true" caption="Stepping through `useXmasCone` in `systray.cpp`, `MinimalView.qml`, `BannerCone.qml`, `NoMedialibHome.qml`, and ending on `MainDisplay.qml`." >}}

Four of the five files follow the same straightforward pattern: swapping the image `source` (using `vlc48-xmas.png` in `MinimalView.qml` and `BannerCone.qml`, and `vlc128-xmas.png` in `systray.cpp` and `NoMedialibHome.qml`). Here's a quick screenshot showing a few of those spots in the UI:

![Screenshot of VLC's minimal view and system tray, calling out the themed cone icons in the system tray, minimal view, and banner, along with a Where's Waldo face sneaking into the system tray.](vlc-santa-hat/cones.webp "Just to visualize where a few of these icons live in the UI. Not exhaustive; these are simply the ones I could wrangle into one screenshot.")

## The Konami Code

That leaves `MainDisplay.qml`, and it's the odd one out. It isn't setting an icon at all. Instead, when `MainCtx.useXmasCone()` is true, it connects something called `kc_pressed` to toggle `voronoiSnowLoader`. That variable name looks completely random, so let's ask `grep` what it is.

{{< asciinema src="vlc-santa-hat/10-grep-kc.cast" poster="npt:4" caption="Grepping for `kc_pressed` (6 hits)." >}}

Out of 6 hits, two are header declarations, two are member-function pointers (`InterfaceWindowHandler::kc_pressed` and `MainCtx::kc_pressed`) being wired together, and one is `MainDisplay.qml`. That leaves a single line that actually fires it: `emit kc_pressed()` on line 259 of `interface_window_handler.cpp`.

{{< asciinema src="vlc-santa-hat/11-kc-handler.cast" poster="npt:5" keystroke="true" controls="true" caption="Opening `interface_window_handler.cpp` at line 259, indexing with `!ctags %`, and jumping to the `kc` array definition." >}}

> Notice the `!ctags %` command I ran inside Vim. `ctags` is a CLI tool that builds an index (`tags`) of functions, classes, variables, and symbols so your editor can jump straight to their definitions. Prefixing a Vim command with `!` runs it in the shell, and `%` stands for the current file. That let me jump straight to the `kc` array definition with `Ctrl+]`.

Inside `case QEvent::KeyPress`, VLC tracks an offset variable, `i_kc_offset`. Each key press is compared against the `kc` array: a match increments the offset, a mismatch resets it back to `0`. Once the entire sequence matches, `i_kc_offset` equals the length of `kc`, resets to `0`, and emits `kc_pressed()`.

```cpp
const Qt::Key InterfaceWindowHandler::kc[10] =
{
    Qt::Key_Up, Qt::Key_Up,
    Qt::Key_Down, Qt::Key_Down,
    Qt::Key_Left, Qt::Key_Right, Qt::Key_Left, Qt::Key_Right,
    Qt::Key_B, Qt::Key_A
};
```

Reading those 10 lines did nothing at first. Then I started typing them myself and the old childhood muscle memory kicked in. It's the exact cheat code I used to type in on the 8-bit classic {{<a_blank title="Contra" url="https://en.wikipedia.org/wiki/Contra_(video_game)">}} to get extra lives. I beat that game so many times the ending is still etched into my brain (green helicopter lifting off as the island blows up).

Of course, it's the **Konami Code**! Those cryptic variable names (`kc`, `i_kc_offset`, `kc_pressed`) were just its initials all along. If you've never heard how it came to be, Gaming Historian's video is a treat:

{{<youtube id="MkSYX0N07CQ" caption="_The Story of the Konami Code_ by Gaming Historian.">}}

> If you enjoy a YouTube video as much as I enjoyed this one, consider saving a local copy. It's been online for 9 years, sure, but you never know how long anything lasts on the internet. Laura Michet wrote a great post on {{<a_blank title="why you should download your favorite YouTube videos" url="https://blog.lauramichet.com/you-should-just-download-your-favorite-youtube-content-and-put-it-on-a-hard-drive-in-your-home/">}}.

The video doesn't mention VLC, though, so I tried typing the Konami Code into VLC myself. And it snowed!

{{<video src="vlc-santa-hat/vlcKonami.webm" caption="Entering the Konami Code in VLC makes it snow right across the player.">}}

## Wait, what else is in `assets.qrc`?

So it wasn't _just_ an `if` statement after all! Still, we left a couple of loose ends back in `assets.qrc`. Sitting right next to `vlc-xmas` were two other unusually named cones: `vlc-aprilfools` and `vlc-kb`.

```xml
<qresource prefix="/logo">
    <file alias="vlc256.png">../../../share/icons/256x256/vlc.png</file>
    <file alias="vlc128.png">../../../share/icons/128x128/vlc.png</file>
    <file alias="vlc16.png">../../../share/icons/16x16/vlc.png</file>
    <file alias="vlc48.png">../../../share/icons/48x48/vlc.png</file>
    <file alias="vlc128-xmas.png">../../../share/icons/128x128/vlc-xmas.png</file>
    <file alias="vlc48-xmas.png">../../../share/icons/48x48/vlc-xmas.png</file>
    <file alias="vlc128-aprilfools.png">../../../share/icons/128x128/vlc-aprilfools.png</file>
    <file alias="vlc48-aprilfools.png">../../../share/icons/48x48/vlc-aprilfools.png</file>
    <file alias="vlc128-kb.png">../../../share/icons/128x128/vlc-kb.png</file>
</qresource>
```

Unlike the Santa hat, I'd never seen either of these in 13+ years of using VLC, so naturally I opened them up to see what they look like.

![Three themed VLC traffic cone icons side by side: the Santa hat cone, a googly-eyed orange cone-fish blowing bubbles for April Fools, and a yellow-and-black striped cone with a red blood stain on the base.](vlc-santa-hat/icons.webp "The three themed cones bundled inside `assets.qrc`: `vlc-xmas`, `vlc-aprilfools`, and `vlc-kb`.")

Let's start with `vlc-aprilfools`. This time, we'll search for all three variants (`vlc128-aprilfools`, `vlc48-aprilfools`, and `vlc-aprilfools`) at once using `grep`'s extended regex flag (`-E`).

{{< asciinema src="vlc-santa-hat/12-aprilfools.cast" poster="npt:13" keystroke="true" caption="Grepping `vlc128-aprilfools`, `vlc48-aprilfools`, and `vlc-aprilfools` (6 hits), then opening the sole code match in `help.cpp` at line 104." >}}

Quick and clean. Outside `Makefile.am` and `assets.qrc`, there's a single hit inside `AboutDialog` (`help.cpp`), and it only fires on April 1 (respecting the same `qt-icon-change` toggle). No wonder it stayed invisible for 13 years. There are only so many April Fools jokes you can run into in a day, let alone inside an About dialog.

That leaves the mystery cone: `vlc-kb`.

{{< asciinema src="vlc-santa-hat/13-grep-kb-v4.cast" poster="npt:7" caption="Grepping `vlc128-kb` and `vlc-kb`: only `share/Makefile.am` and `assets.qrc`, zero code usages." >}}

Nothing. Zero code usages!

## The Branch Plot Twist

Wait—is `vlc-kb` just dead code, or did something change in how VLC's UI works? Let me check what version of VLC is actually installed on my machine versus what I cloned.

![VLC's About dialog showing the installed release version, 3.0.24.](vlc-santa-hat/about.webp "Version of VLC installed on my machine, `3.0.24`.")

Next, I looked around the root of the cloned repo for a `CHANGELOG.md` to see which version I was reading. There wasn't one, just an old-school `NEWS` file. Opening it and jumping to `Interfaces` explained everything:

{{< asciinema src="vlc-santa-hat/14-news.cast" poster="npt:2" keystroke="true" controls="true" caption="Checking the repo root with `ls`, then opening `NEWS` to see `4.0.0-dev` on line 1 and the QML UI rewrite under `Interfaces`." >}}

**Lesson learned: don't assume the code in front of you maps 1:1 to the app on your screen.** I ran `git clone` without `--branch`, which dropped me onto `master` by default. Even though I knew `master` is VLC 4.0 while my desktop runs 3.0, I kept going to make this point, and because both versions share the same headline behavior (Santa hat + Konami Code snow), it was ridiculously easy to mentally wire 4.0's QML code straight into 3.0's window. Nothing we found so far is wasted (it's a legit peek at VLC 4), yet hitting a ghost like `vlc-kb` is a good nudge to always check your branch against the binary you're actually running.

Before leaving `master`, I grabbed a {{<a_blank title="VLC nightly build" url="https://nightlies.videolan.org/">}} (specifically the {{<a_blank title="win64 nightly build" url="https://artifacts.videolan.org/vlc/nightly-win64/20261224-0426/">}}) just to put a face to all that QML code we read. Fun fact: they're called "nightly builds" because teams traditionally schedule an automated build of the latest codebase to run overnight every day.

Here's the rewritten UI in action after entering the Konami Code:

{{<video src="vlc-santa-hat/vlc4.webm" caption="It looks so... how do I put it? Rounded? Modern?">}}

## Switching to `3.0.x`

Time to find and clone the branch everyone actually runs.

> Add `--revision=75cd67643cf135f0588e31075111e8f3f85658d1` to `git fetch` if you're still following along.

{{< asciinema src="vlc-santa-hat/15-checkout-v3.cast" poster="npt:5" controls="true" caption="Listing remote branches, shallow-fetching and checking out `3.0.x`, then confirming with `head NEWS` (`3.0.24` to `3.0.25`)." >}}

Using the same playbook as before, I grepped for `vlc-xmas` to find `3.0.x`'s resource file (its equivalent of `assets.qrc`), fingers crossed that the keyword hadn't changed.

{{< asciinema src="vlc-santa-hat/16-grep-xmas-v3.cast" poster="npt:5" caption="Grepping `vlc-xmas` in `3.0.x` (7 hits) and opening `modules/gui/qt/vlc.qrc` at line 7." >}}

Opening `vlc.qrc` (which later became `assets.qrc` in 4.0) immediately showed an interesting difference from `master`: both `vlc-xmas` and `vlc-kb` were sitting right there, while `vlc-aprilfools` hadn't been added yet.

We could trace `vlc-xmas` through `3.0.x` too, but we already unpacked how the Santa hat check works (`dayOfYear() >= 354` + `qt-icon-change`), and the core idea is the same. Rather than repeating ourselves, let's jump straight to the mystery we couldn't crack on `master`: `vlc-kb`.

{{< asciinema src="vlc-santa-hat/17-kb-v3.cast" poster="npt:7" caption="Grepping `vlc128-kb` and `vlc-kb` in `3.0.x` (3 hits) and opening `interface_widgets.cpp` at line 463." >}}

Found it, inside `BackgroundWidget::titleUpdated()` in `modules/gui/qt/components/interface_widgets.cpp`! And of course, `kb` stands for {{<a_blank title="Kill Bill" url="https://en.wikipedia.org/wiki/Kill_Bill:_Volume_1">}}. _Don't ask_ why I didn't guess that from the yellow-and-black color scheme, even with the blood stain sitting right on the base.

Instead of simply comparing against `"kill bill"`, the author checks case-insensitively whether `"kill"` appears _anywhere_ in the title, followed by a single character (a space, dot, hyphen, etc.) and then `"bill"` (`i_pos + 5`). Even better, the words are split into concatenated string literals (`"Ki" /* Bps */ "ll"` and `"Bi" /* directional */ "ll"`), disguised with bogus unit/technical comments so anyone grepping for `"kill bill"` comes up empty. (Notice it even takes priority over the Santa hat if you happen to watch _Kill Bill_ on Christmas!)

Now I'm left wondering: did VLC 4 hide it even better, or just leave it behind during the QML rewrite? That's a rabbit hole for another post.

![The theatrical poster for Kill Bill: Volume 1, showing The Bride in her iconic yellow-and-black tracksuit.](vlc-santa-hat/kbPoster.webp 'Source: {{<a_blank title="FilmArt Gallery: Kill Bill: Volume 1 poster" url="https://filmartgallery.com/collections/kill-bill-movie-posters/products/kill-bill-volume-1">}}')

## Oh, about that Trojan...

Remember when I said as a kid I thought the VLC Santa hat was a trojan? That wasn't just paranoia. When we were in the days of very limited internet access and movies were on USB sticks, trojans were all over the place. My first encounter was the "shortcut virus" which would hide your USB files and replace them with `.lnk` shortcuts, propagating from stick to PC to stick just like a trojan horse spawning an Odysseus who then goes on to build another trojan horse.

I became the neighborhood tech kid for a while off three admin commands: `attrib d:\*.* /d /s -h -r -s`, `del *.lnk`, and `del autorun.inf` (I had to Google the exact flags just now, though they used to live in muscle memory). If you want the backstory, {{<a_blank title="Krebs on Security's 2010 report on the Windows shortcut flaw" url="https://krebsonsecurity.com/2010/07/experts-warn-of-new-windows-shortcut-flaw/">}} is one of the few original write-ups still online. Almost every other forum post from that era is dead now, which makes you wonder what today's web will look like in another decade or so with {{<a_blank title="bot traffic outnumbering human traffic" url="https://radar.cloudflare.com/traffic#bot-vs-human">}}.

## Wrapping up

Not bad at all for what I thought would be a quick peek under VLC's Santa hat!

Thanks for reading along. If you enjoyed poking around the codebase with me and want to support more deep dives like this, consider {{<a_blank title="buying me a coffee" url="https://buymeacoffee.com/priyavrat">}}.

Happy Holidays and a great New Year in advance!
