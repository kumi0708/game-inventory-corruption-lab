[日本語](README.md) | **English**

# PO IS 67 — One letter, 67 mandarins

In memory, the kana ポ (*po*) is just the number 67. You play as Posuto (ポスト, “postbox”), a walking Japanese mailbox. Swap one letter of your name with the count on a box, and a single mandarin becomes an eruption of 67. Swap it with a balloon count and the whole house takes off. This pixel-art action game turns the famous item duplication glitch of the first *Pokémon* games into its only rule.

### ▶ [Play in your browser](https://kumi0708.github.io/game-inventory-corruption-lab/?lang=en)

[![Title screen](docs/images/hero-en.png)](https://kumi0708.github.io/game-inventory-corruption-lab/?lang=en)

| [Play](https://kumi0708.github.io/game-inventory-corruption-lab/?lang=en) | [Lab](https://kumi0708.github.io/game-inventory-corruption-lab/?lang=en#/lab) |
|---|---|
| Three stages, plus a sandbox that uses your own name | Four readings of eight lamps, why you swap twice, and a galaxy that turns to noise |

## Put in ポ, get 67

![Swapping ポ with the count makes 67 mandarins erupt and fill the pit](docs/images/burst.gif)

No code ever multiplies anything. The 67 that used to be a letter is now read as a count. In exchange, ポ disappears from your name, and the old count of 1 moves in as a broken letter.

## Stages

| 1 One mandarin | 2 Lift the house | 3 Get your name back |
|---|---|---|
| ![Stage 1](docs/images/stage1.png) | ![Stage 2](docs/images/stage2.png) | ![Stage 3](docs/images/stage3.png) |
| Fill a pit, then ride up a shaft. Each letter is a different number | Fly over the peaks and dodge the crows | Add 3 to 64, and turn 147 stars into one |

![140 mandarins push the postbox to the top of a cliff](docs/images/rise.gif)

![67 balloons lift the house, and each popped balloon changes the letter](docs/images/fly.gif)

The night sky in stage 3 has 147 stars, the same number as ト (*to*). Swap them and one star remains while ト returns to your name. Complete the name and the sun rises.

![147 stars collapse into one and ト returns](docs/images/stars.gif)

![The name is whole, postcards fly and morning comes](docs/images/dawn.gif)

![Stage 3 cleared](docs/images/clear-en.png)

In “Your own name”, type a name in kana and multiply mandarins, daruma dolls and temari balls.

![The sandbox overflowing with temari, daruma and mandarins](docs/images/free.png)

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Walk | Arrows / A, D | ◀ ▶ |
| Jump (hold to rise in stage 2) | Space / ↑ | Jump |
| Swap letter and count | X / Enter | Swap |
| Choose a letter | Z | Letter |
| Add one / take one (stage 3 and sandbox) | C / V | ＋1 / −1 |
| Restart / title | R / Esc | Title |

![Phone screens](docs/images/mobile.png)

## How it works

### 1. The same eight bits, read differently

![Eight bits are a letter in a name slot and 67 in a count slot](docs/images/fig-bits-en.svg)

A byte does not say whether it is a letter or a count. The program that reads it, and the place it is read from, decide. The game shows this with eight lamps on every swap.

| Read as a letter | Read as a count |
|---|---|
| ![ポ and eight lamps](docs/images/read-letter-en.png) | ![67 and the same eight lamps](docs/images/read-count-en.png) |

In the lab you can flip each lamp and read the byte four ways: letter, count, color and height.

![Changing the lamps changes the letter, the mandarins, the flag color and the balloon height together](docs/images/lab-lamps.gif)

The letter numbers follow the Japanese version of the first *Pokémon* games (checked against the [pret/pokered character map](https://github.com/pret/pokered/blob/master/constants/charmap.asm)). へ, り, べ and ぺ share one number between hiragana and katakana.

| ポ po | プ pu | ピ pi | パ pa | ス su | ト to |
|---|---|---|---|---|---|
| 67 | 66 | 65 | 64 | 140 | 147 |

Code: [`mem.mjs`](docs/js/mem.mjs) (`letter`, `code`, `bits`)

### 2. Six slots, index 14 (out-of-bounds access)

![Swapping name slot 1 with number 14, beyond the slots](docs/images/fig-memory-en.svg)

Names and boxes live in one `Uint8Array`. Only numbers 1 to 6 are name slots, but the swap never checks. Ask for number 14 and it reaches past the name into a box’s count.

```js
export function swapLetters(mem, a, b, check = false) {
  if (check && (a > SLOTS || b > SLOTS)) return false;   // the one line that should have been there
  const t = mem[a - 1]; mem[a - 1] = mem[b - 1]; mem[b - 1] = t; return true;
}
```

The strip at the bottom of the game shows this memory directly. Everything right of the red line is out of bounds. Turn on “Range check” in the sandbox and that single `if` stops the trick.

Code: [`mem.mjs`](docs/js/mem.mjs) (`swapLetters`, `countAt`), [`core.mjs`](docs/js/core.mjs) (`act`, `casting`)

### 3. Nothing is created

A swap only trades places, so the **sum of all bytes never changes**. A test checks that the sum stays the same from the first to the last frame of stage 1.

The number of mandarins on screen always follows the count in memory. If the count becomes 67, 67 come out. If it returns to 1, the rest are pulled back into the box.

```js
const want = n > 1 ? n : 0, have = /* how many are out now */;
if (want > have) s.queue[k] += want - have;              // pour out the difference
```

Code: [`core.mjs`](docs/js/core.mjs) (`emit`, `pour`)

### 4. Lose one item, shift one letter

![Subtracting 1 from 67 gives ポ, プ, ピ, パ](docs/images/fig-ladder-en.svg)

Counts and letters are the same numbers, so a popped balloon also changes the letter you get back. Stage 3 runs this in reverse: add 3 mandarins to the 64 of パ to recover ポ.

![Adding three mandarins to get ポ back](docs/images/name.gif)

In the sandbox, take one from a box holding 0 and you get 255. One byte wraps from 0 around to 255 (underflow).

Code: [`core.mjs`](docs/js/core.mjs) (`change`, `fly`)

### 5. Why swap twice?

![Two swaps restore only the items that were dragged in](docs/images/fig-twice-en.svg)

![Running the three steps in the lab](docs/images/lab-twice.gif)

The original trick swaps a whole name, not one letter. Besides the count you want, it breaks the kind and count of the neighboring items.

So you move the multiplied item out of the affected area and do the same swap again. Swapping twice cancels out, which repairs only the damage. Just two bytes end up different. ポ left as 67 mandarins, so it does not return to the name.

The three buttons in the lab run exactly this:

```js
export const recipe = [m => M.swapBlocks(m, 1, 14), m => M.swapItems(m, 0, 3), m => M.swapBlocks(m, 1, 14)];
```

Code: [`mem.mjs`](docs/js/mem.mjs) (`swapBlocks`, `swapItems`), [`lab.mjs`](docs/js/lab.mjs) (`recipe`)

### 6. It happens to scientific data too

![Reading two bytes in the other order gives another number](docs/images/fig-endian-en.svg)

FITS, the astronomy image format, stores 16-bit numbers high byte first. Assume low byte first and the galaxy turns to noise, although not one byte is damaged. All four images below are the same 32,000 bytes.

| Right order | Reversed |
|---|---|
| ![A spiral galaxy](docs/images/galaxy-right.png) | ![Noise](docs/images/galaxy-wrong.png) |
| **8 bits each** | **As letters** |
| ![A galaxy with every other dot scrambled](docs/images/galaxy-bytes.png) | ![Meaningless letters](docs/images/galaxy-text.png) |

```js
right: (d, i) => d.getUint16(i * 2, false),   // high byte first
wrong: (d, i) => d.getUint16(i * 2, true),    // low byte first
```

The galaxy itself comes from a formula: logarithmic spiral arms plus a bright core.

Code: [`lab.mjs`](docs/js/lab.mjs) (`galaxy`, `READ`)

### 7. Moving a pile of 67

![Move, measure overlap, push apart, keep the motion as velocity](docs/images/fig-pbd-en.svg)

The pile uses position-based dynamics (PBD). Overlapping pairs are pushed apart six times per frame, and the distance actually moved becomes the next velocity. With no forces to blow up, 140 mandarins can be packed into a shaft at once.

Checking every pair would be slow, so items are sorted into a 17-pixel grid and only neighboring cells are compared.

The hero stands on items below and pushes items above aside. When buried, the hero floats up, so you can swim through an eruption.

Code: [`phys.mjs`](docs/js/phys.mjs) (`advance`), [`core.mjs`](docs/js/core.mjs) (`push`)

### 8. The balloon bunch and the height of the house

Balloons are arranged like sunflower seeds. Turn about 137.5 degrees for each one and move outward with the square root of its index, and any number forms a round bunch. Each balloon follows on its own spring, which makes the bunch sway.

```js
const a = i * 2.39996, r = 4.7 * Math.sqrt(i + .5);
```

The height of the house depends only on the count in memory. 67 cannot clear the second peak. You need the 140 of ス or the 147 of ト.

Code: [`view.mjs`](docs/js/view.mjs) (`fleet`), [`core.mjs`](docs/js/core.mjs) (`base`, `fly`)

### 9. Rules, screen and sound kept apart

![What happens in one frame](docs/images/fig-loop-en.svg)

`core.mjs` knows nothing about drawing or sound. Each `step()` advances one frame and lists events such as “swapped” or “balloon popped”. The screen and the sound only read them. The music adds instruments as more items come out.

An autopilot that only produces key input can finish all three stages, so everything is tested without a browser. The same autopilot plays behind the title screen.

Code: [`core.mjs`](docs/js/core.mjs) (`step`), [`bot.mjs`](docs/js/bot.mjs), [`audio.mjs`](docs/js/audio.mjs), [`test/`](test)

### 10. Pixel art drawn by code

![The postbox walking, blinking and opening its mouth, then mandarins, daruma, temari, balloons and a crow](docs/images/sprites.png)

![Sky, mountain and town, terrain, then characters and display](docs/images/layers.png)

- **Dithering**: a 4×4 dot pattern blends a few colors smoothly. Sky, mountain and ground share one function.
- **Terrain**: depth from the surface and distance to the sides are counted first, then used to paint snow, edges and rock. 0s and 1s are carved into the rock.
- **Stamps**: each letter of the name is a postage stamp. Numbers outside the letter table become a scrambled pattern derived from the number.
- **Logo**: the “67” is made of 67 mandarins.

The game loads no image or audio files.

Code: [`art.mjs`](docs/js/art.mjs)

## Files

| Path | Role |
|---|---|
| `docs/js/mem.mjs` | Memory, letter table, swaps |
| `docs/js/phys.mjs` | Piles of items |
| `docs/js/core.mjs`, `levels.mjs` | Game rules and stages |
| `docs/js/view.mjs`, `art.mjs`, `audio.mjs` | Screen, pixel art, sound |
| `docs/js/game.mjs`, `app.mjs`, `i18n.mjs` | Flow, controls, Japanese and English |
| `docs/js/lab.mjs` | Lab |
| `docs/js/bot.mjs` | Autopilot |
| `tools/` | Export of diagrams, images and GIFs |

## Run it locally

```bash
python3 -m http.server 8000 --directory docs
```

Open <http://localhost:8000>. No build step and no dependencies.

```bash
npm test
```

`node tools/diagrams.mjs` exports the diagrams and `node tools/capture.mjs` the screenshots (the latter needs `playwright-core`, Chrome and Pillow).

---

The subject is the item duplication glitch known from the Japanese *Pokémon Red and Green*, where a number chosen with the Select button survives into battle. The letter numbers and “number 14” follow the original, but the memory layout is simplified for this game and differs from the real one. Stages 1 to 3 swap a single letter instead of a whole name. Trying this on a real cartridge can corrupt your save data. Characters, stages, art and sound are original, and this project is not affiliated with Nintendo, The Pokémon Company or Japan Post.
