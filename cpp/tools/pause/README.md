# Pause menu navigation

Blood 0.0.30 converts the two columns of action IDs in main.blood into
positions and directional links for the game. The generated table is
checked in so Android, desktop and Emscripten builds use the same layout
without requiring a Blood toolchain. After changing the order, run here

    blood test
    blood run > ../../src/pause.inc

The narrow layout stacks the columns. View::menuNext connects the bottom
of each section to the top of the other one in that layout.
