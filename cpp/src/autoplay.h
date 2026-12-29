#pragma once
/** The Auto button: the computer plays for you for the full game, bosses, new worlds and new tries too, until you press it again.
    That game ends on the starting screen: after Play or Resume there, three games by hand come first.
    A game by hand also ends with a new world, another hero or losing. */
struct AutoPlay {
  static constexpr int WAIT = 3; static constexpr float LONG = 60; // A game by hand counts from a minute of playing, so pressing Resume three times is not three games.
  bool on = false, used = false; int wait = 0; float hand = 0;
  bool ready() const { return used || wait == 0; }
  /** The button. In a game where it has been used, it can go off and on again. */
  bool press() { if (!ready()) return false; on = !on; used = true; return true; }
  void play(float dt) { if (!used) hand += dt; }
  void newGame() { if (used) { on = used = false; wait = WAIT; hand = 0; } else if (hand >= LONG) { hand = 0; if (wait > 0) wait--; } }
  /** A new world, another hero, or a new try. Only a game by hand ends here. */
  void goesOn() { if (!used) newGame(); }
  /** What is written down. A game with Auto that is left in the middle is over. */
  int kept() const { return used ? WAIT : wait; }
};
