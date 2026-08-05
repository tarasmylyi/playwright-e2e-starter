# VHS tape -- renders docs/media/demo.gif
#
#   vhs docs/demo.tape
#
# Requires https://github.com/charmbracelet/vhs (needs ttyd + ffmpeg, so run it on
# macOS, Linux or WSL -- ttyd has no Windows build).
#
# The reason the demo is scripted rather than screen-recorded: vhs renders a
# terminal in a headless container. There is no desktop in frame, no window title,
# no bookmark bar, no notification, no other project's name in a tab. The recording
# is clean because of how it is produced, not because someone remembered to tidy up
# before hitting record.

Output docs/media/demo.gif

Set Shell "bash"
Set FontSize 15
Set Width 1280
Set Height 720
Set Padding 24
Set Theme "Catppuccin Mocha"
Set TypingSpeed 45ms
Set PlaybackSpeed 1.0

# Start from an empty prompt so nothing from a previous command is on screen.
Hide
Type "clear" Enter
Sleep 500ms
Show

Type "npm run test:smoke"
Sleep 600ms
Enter

# The smoke suite is six tests: three UI tests across chromium, firefox and webkit,
# plus three API tests. Allow for the browsers starting and for the API target's
# first request waking a sleeping dyno.
Sleep 60s

Sleep 3s
