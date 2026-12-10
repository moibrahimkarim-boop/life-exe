// LIFE.EXE  The Guide. Every explanation lives here, not on the game screen.
// Chapters with a lab contain <div class="lab" data-lab="..."> blocks that the game turns into live experiments.
window.GUIDE = [
// ================= PLAY =================
{ id: 'welcome', sec: 'PLAY', title: 'Welcome', html: `
<p class="kick">CHAPTER 01</p><h1>Welcome to LIFE.EXE</h1>
<p class="lead">A game about watching life invent itself.</p>
<p>Every creature here is modelled on a real microbe or micro-animal: Volvox, Paramecium, Hydra, comb jellies and 45 more. Each one carries a tiny artificial brain. Nobody tells it what to do. Nobody programmed it to chase food, flee hunters or have babies at the right moment. It only has a body, a few senses and three things it can do.</p>
<p>At the start every brain is random, so most creatures drift about clumsily. A few get lucky and eat. Those live longer and have babies, and each baby gets a copy of its parent's brain with a few small random changes. Over many generations, brains that work spread and brains that fail disappear.</p>
<p>That is <b>evolution</b>, and it really happens here. When you see creatures turning toward food on Day 20, nobody wrote that behaviour. It appeared.</p>
<div class="box"><b>Your role.</b> You build the world, choose who lives in it, change the sunlight and the food, and watch what happens. You can be a gardener, a scientist or a storm.</div>
<h2>How this Guide works</h2>
<p><b>Play</b> explains the game. <b>How life works</b> explains the rules of the world. The two <b>Study</b> parts are for learning: one opens up a digital creature with live experiments you can touch, the other shows the real biology behind every creature. The <b>Creature Book</b> lists all 49 species.</p>` },

{ id: 'first', sec: 'PLAY', title: 'Your first world', html: `
<p class="kick">CHAPTER 02</p><h1>Your first world</h1>
<ol class="steps">
<li><b>Play.</b> On the title screen choose <b>Play</b>, then <b>New World</b>.</li>
<li><b>Name it</b> and pick a mode. <b>Creative</b> lets you place creatures and food; choose it for your first world.</li>
<li><b>Pick a world type.</b> <b>Balanced</b> is the best place to start.</li>
<li><b>Pick starting creatures.</b> <b>Classic Nine</b> mixes sun eaters, grazers and hunters. You can also choose your own, or start an <b>Empty World</b> and fill it yourself.</li>
<li><b>Create.</b> The world grows while a short loading screen fills up, then life begins.</li>
<li><b>Look around.</b> Drag to move, scroll to zoom. The world has no edges, so keep going. The radar in the corner shows who is nearby.</li>
<li><b>Meet someone.</b> Click a creature to open its card, then press <b>Follow</b>. Press <b>Brain</b> to watch it think, or <b>Study</b> to read about the real organism.</li>
<li><b>Speed up.</b> On the <b>Home</b> tab press <b>+</b> to go faster, for example to <b>10X</b> or <b>50X</b>. Around Day 10 to 20 the first strong family lines usually take over.</li>
<li><b>Experiment.</b> On the <b>Creatures</b> tab pick a species and click in the world to place it. On the <b>World</b> tab change the food and the sunlight.</li>
<li><b>Save.</b> Press <b>Esc</b>, then <b>Save and quit</b>. Your world waits for you under Play.</li>
</ol>
<div class="box">A world that dies out is not a failure. Extinction is a real outcome of evolution, and often the most interesting thing to investigate.</div>` },

{ id: 'controls', sec: 'PLAY', title: 'Controls', html: `
<p class="kick">CHAPTER 03</p><h1>Controls</h1>
<table>
<tr><th>Action</th><th>Mouse or keys</th></tr>
<tr><td>Move around the world</td><td>Drag, or <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> and the arrow keys</td></tr>
<tr><td>Zoom</td><td>Mouse wheel or trackpad pinch</td></tr>
<tr><td>Jump somewhere</td><td>Click the radar</td></tr>
<tr><td>Select a creature</td><td>Click it with the Select tool</td></tr>
<tr><td>Place a creature</td><td>Pick it on the Creatures tab, then click in the world</td></tr>
<tr><td>Pause or play</td><td><kbd>Space</kbd></td></tr>
<tr><td>Advance one tick</td><td><kbd>.</kbd></td></tr>
<tr><td>Slower or faster</td><td><kbd>[</kbd> and <kbd>]</kbd></td></tr>
<tr><td>Follow the selected creature</td><td><kbd>F</kbd></td></tr>
<tr><td>Show names</td><td><kbd>N</kbd></td></tr>
<tr><td>Select, Place, Remove tools</td><td><kbd>V</kbd> <kbd>P</kbd> <kbd>X</kbd></td></tr>
<tr><td>Zoom out to see a whole world</td><td><kbd>O</kbd></td></tr>
<tr><td>Hide the HUD for filming</td><td><kbd>H</kbd></td></tr>
<tr><td>Open this Guide</td><td><kbd>G</kbd></td></tr>
<tr><td>Pause menu</td><td><kbd>Esc</kbd></td></tr>
</table>` },

{ id: 'ribbon', sec: 'PLAY', title: 'The ribbon', html: `
<p class="kick">CHAPTER 04</p><h1>The ribbon</h1>
<p>The bar across the top works like a simplified PowerPoint ribbon: pick a tab and its tools appear in the same row.</p>
<h2>Home</h2>
<ul>
<li><b>Play and Pause</b> start and stop time. <b>Step</b> moves exactly one tick, so you can watch a single decision.</li>
<li><b>Speed</b> (the <b>-</b> and <b>+</b> buttons) runs from 1/4 to 100 times, plus <b>MAX</b>. At 1 times, a day lasts 10 seconds. MAX runs as fast as your computer allows.</li>
<li><b>Go to day</b>: type a day and press <b>Go</b> to fast-forward there and pause.</li>
<li><b>Log</b> opens the world's diary. <b>Save</b> stores the world in this browser.</li>
</ul>
<h2>Creatures (Creative mode)</h2>
<ul>
<li><b>Select</b> opens a creature's card. <b>Place</b> drops the chosen species where you click. <b>Remove</b> clears creatures inside the circle you click.</li>
<li><b>1, 5, 20</b> set how many to place per click.</li>
<li>The <b>chip</b> shows the creature you will place, next to the ones you used recently; hover to see a name. <b>All 49</b> opens the full picker with names, groups and diets, and a search box.</li>
</ul>
<h2>World (Creative mode)</h2>
<ul>
<li><b>Drop food</b> lets you drop a pile of food where you click. <b>Food growth</b> sets how many food pieces appear each tick.</li>
<li><b>Sunlight</b> sets how much energy sunlight gives to sun eaters.</li>
<li><b>Seed</b> is the number that created this world.</li>
</ul>
<h2>View</h2>
<ul>
<li><b>Look</b> switches the art: Neon Reef, Prism or Abyss (see <i>Looks and HUD</i>).</li>
<li><b>Show</b> switches what you see: <b>Art</b>, <b>True size</b>, <b>Energy</b> or <b>Diet</b>.</li>
<li><b>Names</b>, <b>Overview</b>, <b>Follow</b> and <b>Hide HUD</b> do what they say.</li>
</ul>
<div class="box">Everything you change is written in the Log with the exact tick. A world always remembers who interfered with it.</div>` },

{ id: 'modes', sec: 'PLAY', title: 'Modes and world types', html: `
<p class="kick">CHAPTER 05</p><h1>Modes and world types</h1>
<h2>Game modes</h2>
<p><b>Creative.</b> Every tool is on: place creatures, add food, remove creatures, change food growth and sunlight whenever you like. Every action is recorded.</p>
<p><b>Observer.</b> You set the world up, then hands off. Use it when you want to see what evolution does on its own.</p>
<h2>World types</h2>
<table>
<tr><th>Type</th><th>What changes</th><th>A question to ask</th></tr>
<tr><td><b>Balanced</b></td><td>Normal food and sunlight</td><td>Which way of life wins when nobody interferes?</td></tr>
<tr><td><b>Paradise</b></td><td>More food and stronger sun</td><td>Does easy living make brains better, or lazier?</td></tr>
<tr><td><b>Scarcity</b></td><td>Little food and weak sun</td><td>Who survives when every meal counts?</td></tr>
<tr><td><b>Wild</b></td><td>Food patches move every day</td><td>Can creatures cope when the best places keep moving?</td></tr>
</table>
<h2>Starting creatures</h2>
<p><b>Classic Nine</b> mixes every way of life. <b>Random Dozen</b> lets the seed pick twelve. <b>Choose</b> lets you pick. <b>Empty World</b> (Creative only) starts with nobody.</p>
<h2>More options</h2>
<p><b>Seed</b>: the world's random number; share it and a friend gets the same world. <b>Population</b>: how many creatures appear on Day 0. <b>Mutation</b>: how much babies differ from parents (Low 3%, Normal 6%, High 12% of brain numbers change). <b>Sunlight</b>: switch the sun off to see what happens to the algae.</p>` },

{ id: 'looks', sec: 'PLAY', title: 'Looks and HUD', html: `
<p class="kick">CHAPTER 06</p><h1>Looks and HUD</h1>
<h2>Three looks</h2>
<p><b>Neon Reef</b> is the classic look: every species in its own glowing colours. <b>Prism</b> wraps every creature in a slowly turning rainbow aura and makes babies arrive in rainbow bursts. <b>Abyss</b> turns the world into a deep-sea night where everything glows blue like real bioluminescent plankton.</p>
<h2>What the glow means</h2>
<ul>
<li><b>Brightness</b> of a creature and its aura shows its stored energy. A dim creature is close to starving.</li>
<li>A <b>burst</b> when a baby appears marks a birth. A rainbow burst means the baby carries at least one mutation.</li>
<li>A creature's <b>size</b> follows its real body radius, drawn 3.3 times larger so you can see it. Choose the <b>True size</b> data view to see the actual bodies.</li>
<li>Waving tentacles, beating cilia and spinning colonies are <b>decoration</b>. Real movement in the game comes only from the brain's turn and thrust.</li>
<li><b>Sunbeams</b> are drawn as soft pools of light. They are real: sun eaters gain energy inside them.</li>
</ul>
<h2>What you can show</h2>
<p><b>Art</b> is the beautiful view. <b>True size</b> draws each body as a circle at its physical size with a line for its heading. <b>Energy</b> paints creatures from dark (starving) to bright (full). <b>Diet</b> shows how each one feeds: green for sun eaters, white for grazers, cyan for both, red for hunters.</p>
<h2>HUD styles and effects</h2>
<p>In <b>Options</b> choose a <b>Brutal</b> HUD (thick edges and solid shadows) or a <b>Terminal</b> HUD (thin lines and scanlines). <b>Effects</b> High, Medium or Low trades glow and bloom for speed on slower computers.</p>` },

{ id: 'infinite', sec: 'PLAY', title: 'The infinite world', html: `
<p class="kick">CHAPTER 07</p><h1>The infinite world</h1>
<p>There are no walls. Swim off the right edge and you come back on the left; leave the top and you return at the bottom. Mathematicians call this shape a <b>torus</b>, the same trick old arcade games used. You can pan forever and never hit a border.</p>
<p>Creatures sense across the seam too: food just past the right edge is close to a creature near the left edge.</p>
<h2>The radar</h2>
<p>The round radar in the corner shows creatures around the centre of your view, coloured by species. Click anywhere on it to glide there.</p>
<div class="box">Why a torus? A world with walls gives creatures near the edges different lives from those in the middle. Without edges every place follows the same rules.</div>` },

// ================= HOW LIFE WORKS =================
{ id: 'creature', sec: 'HOW LIFE WORKS', title: 'What a creature is', html: `
<p class="kick">CHAPTER 08</p><h1>What a creature is</h1>
<p>A creature is four things: a <b>body</b>, a <b>way of eating</b>, an <b>energy tank</b> and a <b>brain</b>.</p>
<h2>The body</h2>
<table>
<tr><th>Trait</th><th>What it does</th><th>What it costs</th></tr>
<tr><td><b>Size</b></td><td>Holds more energy (180 plus 22 per unit of radius) and catches more light. Hunters can swallow anything clearly smaller than themselves.</td><td>Costs more energy every tick, even standing still.</td></tr>
<tr><td><b>Top speed</b></td><td>How far it can move in one tick.</td><td>Moving costs energy, growing with speed times speed: twice as fast costs about four times as much.</td></tr>
<tr><td><b>Sensor range</b></td><td>How far away it notices food and others.</td><td>Every unit of range costs a little energy every tick.</td></tr>
</table>
<p>No trait is free, which is why different bodies can win in different worlds.</p>
<h2>The species</h2>
<p>A species sets the look, the way of eating and the range its body starts in, all modelled on the real organism. A species <b>never</b> sets behaviour: every new creature starts with a random brain.</p>
<h2>Energy and brain</h2>
<p>Energy goes up when it eats or soaks up light and down every tick; at zero it dies. The brain turns what it senses into what it does. Both have their own chapters.</p>` },

{ id: 'diets', sec: 'HOW LIFE WORKS', title: 'Four ways to eat', html: `
<p class="kick">CHAPTER 09</p><h1>Four ways to eat</h1>
<p>Real microbes feed in very different ways, and so do the creatures. This is what lets many kinds live side by side instead of one kind taking everything.</p>
<table>
<tr><th>Diet</th><th>How it works in the game</th><th>Real examples</th></tr>
<tr><td><b>Grazer</b></td><td>Eats food particles it touches: 40 energy each.</td><td>E. coli, Paramecium, Stentor</td></tr>
<tr><td><b>Sun eater</b></td><td>Gains energy from sunlight every tick: more in brighter light and for bigger bodies, less when crowded, because neighbours shade each other. Cannot eat particles.</td><td>Volvox, diatoms, cyanobacteria</td></tr>
<tr><td><b>Both</b></td><td>Eats particles and uses light, each at 60% strength.</td><td>Euglena, forams with algae inside</td></tr>
<tr><td><b>Hunter</b></td><td>Swallows any creature it touches that is clearly smaller (its radius 1.1 times bigger), gaining 80% of the prey's energy, then needs 30 ticks to digest. Can scavenge particles at 55% strength.</td><td>Didinium, Hydra, Amoeba</td></tr>
</table>
<h2>Sunlight</h2>
<p>Five sunbeams drift slowly through the world, plus a little light everywhere. Every day has a noon and a midnight: light is full at the start of a day and falls to about a tenth at midnight, so sun eaters must survive the night on stored energy.</p>
<div class="box">Hunting and eating happen on touch, like a mouth that is always open. Getting close, or staying away, is up to the brain. Nobody programmed hunters to chase or prey to flee.</div>` },

{ id: 'energy', sec: 'HOW LIFE WORKS', title: 'Energy budget', html: `
<p class="kick">CHAPTER 10</p><h1>Energy budget</h1>
<p>Every tick a creature pays:</p>
<table>
<tr><th>Cost</th><th>Energy per tick</th></tr>
<tr><td>Being alive</td><td>0.035</td></tr>
<tr><td>Body size</td><td>0.006 times radius</td></tr>
<tr><td>Sensors</td><td>0.0006 times sensor range</td></tr>
<tr><td>Brain</td><td>0.004 times 6 hidden neurons</td></tr>
<tr><td>Moving</td><td>0.012 times speed squared times radius, divided by 6</td></tr>
</table>
<p>A medium creature standing still burns about <b>0.15 energy per tick</b>, roughly 90 a day, a little more than two pieces of food. Racing at full speed can cost several times more. Try it in the <b>Energy calculator</b> in Study.</p>
<h2>Dying</h2>
<p>A creature dies when its energy reaches zero, when it reaches 4,200 ticks old (seven days), or when a hunter eats it.</p>
<div class="box">The game keeps an exact energy account: energy at the start, plus food and light gained, minus everything spent and lost. Automated tests check that energy is never created or destroyed by mistake.</div>` },

{ id: 'brain', sec: 'HOW LIFE WORKS', title: 'The brain', html: `
<p class="kick">CHAPTER 11</p><h1>The brain</h1>
<p>Each creature has a small <b>neural network</b>: the same building block as modern AI, only tiny.</p>
<h2>Nine senses</h2>
<table>
<tr><th>Input</th><th>Meaning</th></tr>
<tr><td>food near</td><td>How close the nearest food is, if it is inside sensor range. 0 means none seen.</td></tr>
<tr><td>food angle</td><td>Where that food is: 0 straight ahead, minus to the left, plus to the right, 1 directly behind.</td></tr>
<tr><td>other near</td><td>How close the nearest other creature is.</td></tr>
<tr><td>other angle</td><td>Where that creature is.</td></tr>
<tr><td>other size</td><td>Whether it is bigger (plus) or smaller (minus) than me.</td></tr>
<tr><td>energy</td><td>How full my own tank is.</td></tr>
<tr><td>crowding</td><td>How many others are inside my sensor range, like bacterial quorum sensing.</td></tr>
<tr><td>light</td><td>How bright it is where I am.</td></tr>
<tr><td>last turn</td><td>What I did last tick: a tiny memory.</td></tr>
</table>
<p>It knows <b>nothing else</b>: not the map, not food beyond its range, not the names of species, not the day.</p>
<h2>Three actions</h2>
<p><b>Turn</b> left or right (up to about 10 degrees a tick), <b>thrust</b> from still to top speed, and <b>reproduce</b>: when this output is positive it tries to have a baby.</p>
<h2>How it decides</h2>
<p>Between senses and actions sit six hidden neurons. Each one multiplies every input by its own number (a <b>weight</b>), adds the results plus one more number (a <b>bias</b>), and squashes the total between minus 1 and plus 1 with a function called <b>tanh</b>. The three outputs do the same with the six hidden neurons. That is 81 numbers in total, and a few dozen multiplications every tick.</p>
<p>See the real numbers in <i>The maths of one decision</i> in Study, and play with a real evolved brain in the <i>Brain lab</i>.</p>
<h2>Is this like ChatGPT?</h2>
<p>Same building block, different learning. Most modern AI is trained with <b>gradient descent</b>: it is corrected on millions of examples. Here nothing is ever corrected. Brains are copied with random changes and the world decides which copies survive. This is called <b>neuroevolution</b>.</p>` },

{ id: 'babies', sec: 'HOW LIFE WORKS', title: 'Babies and mutation', html: `
<p class="kick">CHAPTER 12</p><h1>Babies and mutation</h1>
<h2>When a creature can have a baby</h2>
<ol class="steps"><li>Its <b>reproduce</b> output is positive.</li><li>It has at least <b>170 energy</b>.</li><li>It is at least <b>120 ticks</b> old.</li><li>It has not had a baby in the last <b>90 ticks</b>.</li></ol>
<h2>The price</h2>
<p>The parent gives <b>70 energy</b> to the baby and loses <b>25</b> more in the effort. Splitting too early can starve the parent.</p>
<h2>What the baby gets</h2>
<p>A copy of the parent's 81 brain numbers, its body traits and its species. Then <b>mutation</b>: each brain number has a 6% chance to shift a little; size, speed and sensor range each have a 12% chance to change by about 6%. On average about five brain numbers change per birth.</p>
<p>Most mutations do nothing useful and some hurt. Now and then one makes a creature slightly better at finding food or timing its babies, and that change spreads.</p>
<div class="box">Each baby has one parent, like bacteria splitting in two. Try it yourself in the <b>Mutation lab</b>.</div>` },

{ id: 'evolution', sec: 'HOW LIFE WORKS', title: 'Evolution', html: `
<p class="kick">CHAPTER 13</p><h1>Evolution</h1>
<p>Evolution needs three ingredients, and LIFE.EXE has all of them:</p>
<ol class="steps"><li><b>Variation</b>: creatures differ (random brains, then mutation).</li><li><b>Inheritance</b>: babies are copies of their parent with small changes.</li><li><b>Selection</b>: some variations eat more and leave more babies.</li></ol>
<p>Repeat for many generations and the population changes. Nobody steers it; the world does.</p>
<p>We tested this before giving you the game. The full results are in <i>How evolution found steering</i> in Study.</p>
<h2>What evolution is not</h2>
<ul><li>It does not plan. A creature cannot try to evolve.</li><li>It does not always improve things. Worlds stagnate and die out.</li><li>Better only means better in this world. A Paradise champion can starve in Scarcity.</li></ul>` },

{ id: 'families', sec: 'HOW LIFE WORKS', title: 'Family lines', html: `
<p class="kick">CHAPTER 14</p><h1>Family lines</h1>
<p>Every creature belongs to a <b>family line</b>, a group with a common ancestor, for example <i>Volvox Halo line 1</i>. Creatures of one species that start the world together share a line, and so do creatures you place with one click.</p>
<p>As mutations pile up, a baby's genes can drift away from the ancestor that started its branch. When the difference passes a set limit (a genetic distance of 0.3), the baby <b>starts a new line</b>: same species and look, but a new branch of the family tree. The Log records it.</p>
<p>A line dies out when its last member dies. A species is extinct in your world when its last line is gone.</p>
<div class="box">Lines are about ancestry (who descends from whom). Species are about body plan (what they look like). Two lines of one species can behave very differently.</div>` },

{ id: 'time', sec: 'HOW LIFE WORKS', title: 'Time, speed and seeds', html: `
<p class="kick">CHAPTER 15</p><h1>Time, speed and seeds</h1>
<p>The world moves in small fixed steps called <b>ticks</b>. Each tick, every creature senses, decides, moves, eats and pays its energy, always in the same order. <b>600 ticks make a day.</b></p>
<h2>Speed never changes what happens</h2>
<p>At 1 times the game runs 60 ticks a second; at 10 times, 600. The ticks themselves are identical. Watching at 100 times gives exactly the same history as watching at 1 time, and automated tests check this. If your computer cannot keep up, the game slows down instead of skipping ticks; the real rate shows in the bottom dock.</p>
<h2>Seeds</h2>
<p>All randomness in a world, from random brains and mutations to where food grows, comes from one number, the <b>seed</b>. The same seed, settings and actions give exactly the same world every time. That is what makes experiments fair.</p>` },

{ id: 'events', sec: 'HOW LIFE WORKS', title: 'The log', html: `
<p class="kick">CHAPTER 16</p><h1>The log</h1>
<p>The Log is the world's diary. Everything in it was recorded by the simulation as it happened.</p>
<table>
<tr><th>Entry</th><th>Meaning</th></tr>
<tr><td>First birth, first death, first hunt</td><td>The first time each happened in this world.</td></tr>
<tr><td>First inherited mutation</td><td>The first baby whose genes differ from its parent's.</td></tr>
<tr><td>New family line</td><td>A baby drifted far enough to start a new branch.</td></tr>
<tr><td>Line died out</td><td>The last member of a family line died.</td></tr>
<tr><td>Species extinct</td><td>No creature of that species is left.</td></tr>
<tr><td>You placed, added, removed, changed</td><td>Something you did, with its exact tick.</td></tr>
<tr><td>Day complete</td><td>Creatures alive, births and deaths that day.</td></tr>
</table>` },

// ================= STUDY: THE DIGITAL CREATURE =================
{ id: 'lab-anatomy', sec: 'STUDY: THE DIGITAL CREATURE', title: '1. The brain lab', html: `
<p class="kick">STUDY 01</p><h1>The brain lab</h1>
<p class="lead">This is a real brain. It belongs to a Paramecium Slipper that evolved in a test world (seed 404) and lived on Day 30, in generation 18. It ate 41 pieces of food in its life.</p>
<p>Drag the <b>food</b> and the <b>neighbour</b> around it. Change its energy, the light and how crowded it feels. Watch its nine senses fill up on the left and its three decisions change on the right. The arrow shows where it would turn and how hard it would push.</p>
<div class="lab" data-lab="brain"></div>
<h2>Things to try</h2>
<ul>
<li>Put the food on its right, then on its left. Does it turn toward it? Nobody taught it that: its ancestors that turned toward food simply left more babies.</li>
<li>Move the food outside the dashed ring. The <i>food near</i> sense drops to zero: the creature cannot know the food is there.</li>
<li>Bring the neighbour close and change its size. Does this brain care?</li>
<li>Drop its energy low. Does it stop trying to have babies?</li>
</ul>
<div class="box">Do not read human intentions into these numbers. The brain does not "want" food. It is a fixed chain of multiplications that happened to be kept by selection because creatures carrying it ate more.</div>` },

{ id: 'lab-tick', sec: 'STUDY: THE DIGITAL CREATURE', title: '2. One tick in slow motion', html: `
<p class="kick">STUDY 02</p><h1>One tick in slow motion</h1>
<p>Everything in a world happens in ticks. One tick runs these phases, always in this order:</p>
<ol class="steps">
<li><b>Apply your actions.</b> Anything you placed or changed is applied at the start of the tick and written to the Log.</li>
<li><b>Everyone senses.</b> Every creature reads its nine senses from the same frozen snapshot of the world, so no one sees anyone else's move from this tick.</li>
<li><b>Everyone decides.</b> Each brain turns its nine senses into turn, thrust and reproduce.</li>
<li><b>Bodies move and feed.</b> Each creature turns, moves (wrapping around the edges), eats a food piece it touches, soaks up light if it can, and pays its energy costs.</li>
<li><b>Hunters strike.</b> Each hunter that touches a clearly smaller creature eats it.</li>
<li><b>Babies are born.</b> Creatures whose brain says reproduce, and who can afford it, split off a mutated baby.</li>
<li><b>The dead are removed.</b> Starved, old or eaten creatures leave the world. Lines and species that just died out are logged.</li>
<li><b>Food regrows.</b> New food appears in the drifting patches and scattered around.</li>
</ol>
<p>Then the tick counter goes up by one. Every 600 ticks a day ends: sunbeams drift, the day's numbers are saved and the Log writes a summary.</p>
<div class="box">Why a frozen snapshot? If creatures sensed one at a time, the first ones would see an older world than the last ones, and the order of creatures would change the results. A snapshot keeps it fair and repeatable.</div>` },

{ id: 'lab-math', sec: 'STUDY: THE DIGITAL CREATURE', title: '3. The maths of one decision', html: `
<p class="kick">STUDY 03</p><h1>The maths of one decision</h1>
<p>Here is the same evolved brain making one real decision, with every number shown. The situation: food is fairly close, a little to the <b>right</b>; nobody else is around; energy is 60%; light is 50%.</p>
<div class="lab" data-lab="math"></div>
<h2>What happened</h2>
<ol class="steps">
<li>Each hidden neuron multiplied the nine senses by its nine weights and added them up, plus its bias.</li>
<li>Each total was squashed by tanh. Big positive totals become close to +1, big negative ones close to minus 1.</li>
<li>The turn neuron did the same with the six hidden results. A positive turn means "turn right", toward the food.</li>
</ol>
<p>Nobody chose these weights. They are the survivors of 18 generations of copying with small random changes.</p>` },

{ id: 'lab-energy', sec: 'STUDY: THE DIGITAL CREATURE', title: '4. The energy calculator', html: `
<p class="kick">STUDY 04</p><h1>The energy calculator</h1>
<p>Design a body and see what it costs to run. These are the exact formulas the game uses.</p>
<div class="lab" data-lab="energy"></div>
<h2>What to notice</h2>
<ul>
<li>Doubling speed roughly quadruples the cost of moving. Fast creatures must find food quickly to pay for it.</li>
<li>Long sensors cost energy even when there is nothing to see.</li>
<li>A big body holds more energy and gathers more light, but costs more every tick. That is why tiny, cheap Strepto Chains can outlast big ones in hard times.</li>
</ul>` },

{ id: 'lab-mutation', sec: 'STUDY: THE DIGITAL CREATURE', title: '5. The mutation lab', html: `
<p class="kick">STUDY 05</p><h1>The mutation lab</h1>
<p>The grid shows all 81 brain numbers of the evolved brain: bright for positive, dark for negative. Press <b>Have a baby</b> to copy it with mutations, exactly as the game does. Changed numbers light up.</p>
<div class="lab" data-lab="mutation"></div>
<h2>What to notice</h2>
<ul>
<li>At the normal rate (6%) about five of the 81 numbers change in each birth.</li>
<li>Keep pressing to follow one family down the generations. The genetic distance from the original grows slowly.</li>
<li>When the distance passes 0.3, the game would start a <b>new family line</b>.</li>
<li>Try the High rate: change is faster, but a good brain is also easier to break.</li>
</ul>` },

{ id: 'lab-evolution', sec: 'STUDY: THE DIGITAL CREATURE', title: '6. How evolution found steering', html: `
<p class="kick">STUDY 06</p><h1>How evolution found steering</h1>
<p class="lead">We ran a controlled experiment to check that evolution really works in LIFE.EXE.</p>
<h2>The method</h2>
<ol class="steps">
<li>We made five worlds with different seeds, each starting with three grazer species, and ran them for 30 days.</li>
<li>We took 60 creatures from Day 0 and 60 from Day 30 of each world.</li>
<li>We put each creature <b>alone</b> in the same four test arenas: same food, same start, no babies, 1,800 ticks.</li>
<li>We counted how much food each one ate, and ran the same worlds again with mutation switched off.</li>
</ol>
<p>This is the same idea as a famous real experiment where scientists freeze bacteria and later compare ancestors with descendants side by side (see <i>Evolution you can watch</i>).</p>
<div class="lab" data-lab="results"></div>
<h2>What we found</h2>
<ul>
<li><b>Eating.</b> In all five worlds the Day 30 creatures ate far more: about 1 to 3 pieces on Day 0, between 13 and 47 by Day 30. They also lived longer in the arena: about 900 ticks on Day 0, 1,450 to 1,670 ticks on Day 30.</li>
<li><b>Steering.</b> We showed each brain food on the left and food on the right and checked which way it turned. On Day 0 about a quarter turned toward the food. By Day 30, 94 to 98 out of every 100 did, in every world. Nobody programmed this.</li>
<li><b>Without mutation</b> the gains were much smaller, from about 5 to 27 pieces, because selection could only keep the luckiest starting brains. In some worlds the whole population ended up as near copies of one creature.</li>
</ul>
<div class="box"><b>Limits.</b> One set of rules, grazers only, five seeds and one kind of test. These results show that evolution works in this game; they do not prove anything about other settings until someone tests them.</div>` },

{ id: 'lab-emergence', sec: 'STUDY: THE DIGITAL CREATURE', title: '7. Emergence and its limits', html: `
<p class="kick">STUDY 07</p><h1>Emergence and its limits</h1>
<p><b>Emergent behaviour</b> is behaviour that nobody wrote, which appears from simple rules acting together. Turning toward food is our clearest example: the rules only say "you eat what you touch" and "a random brain controls turning", yet after a few weeks every grazer steers.</p>
<h2>How to tell real emergence from wishful thinking</h2>
<ul>
<li><b>Measure it.</b> Seeing creatures near food is not proof they seek it; food patches might simply be where they drifted. Test brains in a controlled situation, as in the Brain lab.</li>
<li><b>Compare with a control.</b> Run the same seed without the thing you think matters.</li>
<li><b>Use several seeds.</b> One world is one story.</li>
<li><b>Name it carefully.</b> Creatures crowding together are not "cooperating" unless they actually help each other. A hunter near prey is not "planning".</li>
</ul>
<h2>Open questions to explore</h2>
<ul><li>Do prey evolve to keep away from bigger creatures?</li><li>Do sun eaters evolve to stay still in sunbeams?</li><li>Do grazers learn to wait out the night?</li></ul>
<p>Nobody knows yet. Run the experiments and find out.</p>` },

// ================= STUDY: REAL BIOLOGY =================
{ id: 'bio-microbes', sec: 'STUDY: REAL BIOLOGY', title: '1. Meet the microbes', html: `
<p class="kick">BIOLOGY 01</p><h1>Meet the microbes</h1>
<p>Most life on Earth is too small to see. Every creature in LIFE.EXE is modelled on one of these real organisms.</p>
<h2>Bacteria and archaea</h2>
<p>The simplest cells, with no nucleus. Bacteria come in a few basic shapes that biologists still use to identify them:</p>
<table>
<tr><th>Shape</th><th>Name</th><th>In the game</th></tr>
<tr><td>Spheres</td><td>cocci: in chains (strepto), bunches (staphylo), pairs (diplo) or packets (sarcina)</td><td>Strepto Chain, Staph Cluster, Diplo Pair, Sarcina Cube</td></tr>
<tr><td>Rods</td><td>bacilli</td><td>E. coli Rod</td></tr>
<tr><td>Commas</td><td>vibrios</td><td>Vibrio Spark, Bdello Hunter</td></tr>
<tr><td>Spirals</td><td>spirilla and spirochetes</td><td>Spirillum Coil, Spirochete Whip, Magneto Spiral</td></tr>
</table>
<p><b>Archaea</b> look like bacteria but are a separate branch of life; Square Archaeon is one. <b>Cyanobacteria</b> are bacteria that photosynthesise; Anabaena, Spirulina and Trichodesmium are in the game.</p>
<h2>Protists</h2>
<p>Single cells with a nucleus, much larger and more complex than bacteria: ciliates such as Paramecium and Stentor, amoebae, forams and radiolarians with shells, and many more.</p>
<h2>Algae</h2>
<p>Living things that photosynthesise, from single diatoms in glass shells to colonies like Volvox. Dinoflagellates and coccolithophores drift in the sea.</p>
<h2>Micro-animals</h2>
<p>True animals, made of many cells, but tiny: Hydra, rotifers, tardigrades, comb jellies and small jellyfish.</p>` },

{ id: 'bio-move', sec: 'STUDY: REAL BIOLOGY', title: '2. How microbes move', html: `
<p class="kick">BIOLOGY 02</p><h1>How microbes move</h1>
<h2>The flagellar motor</h2>
<p>Many bacteria swim with <b>flagella</b>, long thin threads turned at the base by a real rotary motor in the cell wall, powered by a flow of charged particles. It can spin more than a hundred times a second. When E. coli's flagella all turn one way they bundle into a propeller and it swims straight (a <b>run</b>). When some reverse, the bundle flies apart and the cell <b>tumbles</b> to a new direction.</p>
<h2>Cilia</h2>
<p>Paramecium and other ciliates are covered in thousands of short hairs called <b>cilia</b> that beat in waves, like wind across a field of wheat.</p>
<h2>Other ways</h2>
<ul>
<li><b>Whips:</b> Euglena pulls itself forward with a flagellum at its front.</li>
<li><b>Corkscrews:</b> spirochetes have their flagella inside the cell, so the whole body twists.</li>
<li><b>Crawling:</b> an amoeba pushes out pseudopods and flows into them.</li>
<li><b>Gliding:</b> some diatoms and myxobacteria slide on slime they make.</li>
<li><b>Rolling:</b> a Volvox colony turns as thousands of flagella beat together.</li>
</ul>
<h2>In the game</h2>
<p>Every creature moves with the same two controls, turn and thrust. The waving tentacles and beating cilia you see are drawn for beauty and do not change movement.</p>` },

{ id: 'bio-find', sec: 'STUDY: REAL BIOLOGY', title: '3. How microbes find food', html: `
<p class="kick">BIOLOGY 03</p><h1>How microbes find food</h1>
<h2>Run and tumble</h2>
<p>A bacterium is too small to tell which side of its body has more food on it. So E. coli measures over <b>time</b> instead: it compares the taste of the water now with a second or so ago. If things are getting better it keeps running; if worse, it tumbles sooner and tries a new direction. The result is a wobbly path that drifts toward food. This is called <b>chemotaxis</b>.</p>
<h2>Light and magnets</h2>
<p>Euglena steers toward light using a red eyespot that shades a light sensor (<b>phototaxis</b>). Magnetospirillum lines up with Earth's magnetic field using its chain of magnetic crystals (<b>magnetotaxis</b>).</p>
<h2>In the game</h2>
<p>Game creatures have an easier life: they sense the direction and distance of the nearest food in range directly. What they must evolve is what to <b>do</b> with that information. Their light sense gives only the brightness where they are, so finding a sunbeam is more like chemotaxis: they can only tell whether things are getting better.</p>` },

{ id: 'bio-eat', sec: 'STUDY: REAL BIOLOGY', title: '4. How microbes eat', html: `
<p class="kick">BIOLOGY 04</p><h1>How microbes eat</h1>
<ul>
<li><b>Absorbing:</b> most bacteria soak up dissolved nutrients through their surface.</li>
<li><b>Swallowing:</b> amoebae and many ciliates wrap around food and pull it inside a bubble called a food vacuole. This is <b>phagocytosis</b>.</li>
<li><b>Filtering:</b> choanoflagellates, rotifers and Vorticella beat water toward themselves and catch bacteria from the flow.</li>
<li><b>Photosynthesis:</b> algae and cyanobacteria make sugar from sunlight, water and carbon dioxide, releasing oxygen. Cyanobacteria filled Earth's air with oxygen more than two billion years ago.</li>
<li><b>Chemical energy:</b> Thiomargarita lives on energy from sulfur compounds in the sea floor, with no light at all.</li>
<li><b>Hunting:</b> Didinium swallows Paramecium whole; Bdellovibrio gets inside other bacteria and eats them from within.</li>
<li><b>Both:</b> Euglena photosynthesises in light and eats in the dark. Living both ways is called <b>mixotrophy</b>.</li>
</ul>
<h2>In the game</h2>
<p>These become four diets: grazer, sun eater, both and hunter (see <i>Four ways to eat</i>). Chemical-energy and filter feeders are treated as grazers, a simplification.</p>` },

{ id: 'bio-split', sec: 'STUDY: REAL BIOLOGY', title: '5. How microbes multiply', html: `
<p class="kick">BIOLOGY 05</p><h1>How microbes multiply</h1>
<p>Most bacteria multiply by <b>binary fission</b>: copy the DNA, grow, and split into two. In ideal lab conditions E. coli can divide about every 20 minutes. If that never stopped, one cell would become about 4.7 thousand billion billion cells in a single day. It always stops, because food runs out first, exactly as in the game.</p>
<h2>Other ways</h2>
<ul>
<li><b>Budding:</b> Hydra grows a small copy on its side that breaks off.</li>
<li><b>Babies inside:</b> Volvox grows daughter colonies inside its hollow ball.</li>
<li><b>Two kinds of child:</b> Caulobacter makes one stalked child and one swimmer.</li>
<li><b>Swapping genes:</b> Paramecium can pair up and exchange DNA, a step toward sex.</li>
</ul>
<h2>In the game</h2>
<p>Every creature splits with a single parent, like fission, paying energy for it. There is no gene swapping yet, so all change comes from mutation.</p>` },

{ id: 'bio-evolve', sec: 'STUDY: REAL BIOLOGY', title: '6. Evolution you can watch', html: `
<p class="kick">BIOLOGY 06</p><h1>Evolution you can watch</h1>
<h2>The long-term evolution experiment</h2>
<p>In 1988 the biologist Richard Lenski started 12 flasks of E. coli and has moved them into fresh food every day ever since, for tens of thousands of generations. Every few hundred generations a sample goes in the freezer, a frozen fossil record. Scientists can wake up ancestors and race them against their descendants. The descendants grow faster in those flasks. After about 31,000 generations, one population evolved the ability to eat citrate, something E. coli normally cannot do in air.</p>
<p>Our evolution test does the same thing on a small scale: it compares Day 0 creatures with their Day 30 descendants in identical arenas.</p>
<h2>Antibiotic resistance</h2>
<p>When a population meets an antibiotic, a few cells may already carry a random mutation that helps them survive. The drug kills the rest, the survivors multiply, and soon most of the population is resistant. In a 2016 Harvard experiment, bacteria crossing a giant plate with bands of stronger and stronger antibiotic evolved to survive a dose about a thousand times stronger, in under two weeks.</p>
<h2>How often do real mutations happen?</h2>
<p>For bacteria, roughly one new mutation appears for every few hundred cell divisions. Game creatures mutate far more often, about five changes per birth, so that you can watch evolution in minutes instead of years.</p>` },

{ id: 'bio-light', sec: 'STUDY: REAL BIOLOGY', title: '7. Living light', html: `
<p class="kick">BIOLOGY 07</p><h1>Living light</h1>
<h2>Bioluminescence</h2>
<p>Some living things make their own light with a chemical reaction: a molecule called <b>luciferin</b> reacts with oxygen, helped by an enzyme called <b>luciferase</b>. Noctiluca and Pyrocystis flash blue when the water moves, which is why waves can sparkle at night. Vibrio fischeri glows inside the light organ of the Hawaiian bobtail squid.</p>
<h2>Fluorescence</h2>
<p>A fluorescent molecule absorbs light of one colour and sends out another. The jellyfish Aequorea makes blue light, and its <b>green fluorescent protein</b> (GFP) turns it green. Scientists now attach GFP to other proteins to watch them inside living cells.</p>
<h2>Rainbows without making light</h2>
<p>Comb jellies shimmer with rainbows, but they do not make that light. Their beating plates split passing light into colours, the way a CD does.</p>
<h2>In the game</h2>
<p>All glow in LIFE.EXE is drawn for beauty, with two exceptions that carry real meaning: <b>brightness shows energy</b>, and a <b>rainbow burst marks a baby with a mutation</b>.</p>` },

{ id: 'bio-quorum', sec: 'STUDY: REAL BIOLOGY', title: '8. Counting your neighbours', html: `
<p class="kick">BIOLOGY 08</p><h1>Counting your neighbours</h1>
<p>Bacteria can tell how crowded they are. Each cell releases small signal molecules into the water. When few cells are around, the signal stays faint. When many crowd together it builds up, and above a threshold it switches on new genes in all of them at once. This is <b>quorum sensing</b>.</p>
<p>Vibrio fischeri uses it to decide when to glow: one glowing cell would waste energy, but billions together in a squid's light organ make useful light.</p>
<h2>In the game</h2>
<p>Every creature has a <b>crowding</b> sense: how many others are inside its sensor range. Nothing tells it what to do with that number. Some families may evolve to use it, for example to stop having babies when it is too crowded. Watch for it in the Brain lab with your own creatures.</p>` },

{ id: 'bio-many', sec: 'STUDY: REAL BIOLOGY', title: '9. From one cell to many', html: `
<p class="kick">BIOLOGY 09</p><h1>From one cell to many</h1>
<p>How did single cells become plants and animals? Green algae offer a living staircase:</p>
<table>
<tr><th>Organism</th><th>Cells</th><th>What changes</th></tr>
<tr><td>Chlamydomonas</td><td>1</td><td>A single swimming cell</td></tr>
<tr><td>Gonium</td><td>4 to 16</td><td>A flat plate of cells swimming together</td></tr>
<tr><td>Pandorina</td><td>16</td><td>A tight ball</td></tr>
<tr><td>Volvox</td><td>hundreds to tens of thousands</td><td>A hollow ball with a division of labour: most cells swim, a few make babies</td></tr>
</table>
<p><b>Choanoflagellates</b>, the closest living relatives of animals, show another path. In one species, single cells form rosette colonies when they detect a molecule made by certain bacteria.</p>
<h2>In the game</h2>
<p>Colonies such as Volvox, Gonium and Pandorina are drawn as many cells, but each acts as one creature with one brain.</p>` },

{ id: 'bio-compare', sec: 'STUDY: REAL BIOLOGY', title: '10. Real life and LIFE.EXE', html: `
<p class="kick">BIOLOGY 10</p><h1>Real life and LIFE.EXE side by side</h1>
<table>
<tr><th></th><th>Real microbes</th><th>LIFE.EXE creatures</th></tr>
<tr><td>Control</td><td>Networks of molecules; most microbes have no neurons at all</td><td>A neural network of 81 numbers</td></tr>
<tr><td>Senses</td><td>Chemicals over time, light, touch, magnetism</td><td>Nine fixed senses, including direction to food</td></tr>
<tr><td>Movement</td><td>Flagella, cilia, pseudopods, gliding</td><td>Turn and thrust</td></tr>
<tr><td>Food</td><td>Absorbing, swallowing, filtering, photosynthesis, chemistry</td><td>Grazing, sunlight, both or hunting</td></tr>
<tr><td>Multiplying</td><td>Fission, budding, gene swapping</td><td>One parent splits off a baby</td></tr>
<tr><td>Mutation</td><td>Roughly one per few hundred divisions</td><td>About five brain changes per birth</td></tr>
<tr><td>Generations per day</td><td>Up to dozens</td><td>Several, at any speed you choose</td></tr>
</table>
<div class="box">LIFE.EXE is a model: it keeps the ideas (variation, inheritance, selection, energy limits) and simplifies everything else so you can see evolution happen.</div>` },

// ================= REFERENCE =================
{ id: 'book', sec: 'REFERENCE', title: 'Creature Book', html: '' },

{ id: 'ideas', sec: 'REFERENCE', title: 'Experiments to try', html: `
<p class="kick">REFERENCE</p><h1>Experiments to try</h1>
<p>Run each experiment twice with the same seed and change <b>one thing</b>. Write the seed down.</p>
<ol class="steps">
<li><b>No sun.</b> Classic Nine, then the same seed with Sunlight off. Who takes over when the algae cannot live?</li>
<li><b>Predator release.</b> Run a world to Day 15, then place 20 Didinium Barrels. Do the grazers crash? Do they recover?</li>
<li><b>Fast or far-sighted?</b> Empty world: 20 Spirillum Coils (fast, short senses) and 20 Euglena Whips (far-sighted). Who is left on Day 20?</li>
<li><b>Feast and famine.</b> On Day 10 drop Food growth to 0.3. Does the population recover, and do the survivors look different?</li>
<li><b>Invaders.</b> On Day 20 place 20 fresh creatures. Can random brains beat brains that evolved for 20 days?</li>
<li><b>Night shift.</b> Follow a sun eater through a night with its Brain open. Does its thrust change when light drops?</li>
<li><b>Butterfly effect.</b> Two worlds with the same seed; in one, place a single extra creature on Day 1. How different are they by Day 30?</li>
<li><b>Wild water.</b> A Wild world, where food patches move daily. Do fast species do better than slow ones?</li>
</ol>` },

{ id: 'limits', sec: 'REFERENCE', title: 'What the game can and cannot tell you', html: `
<p class="kick">REFERENCE</p><h1>What the game can and cannot tell you</h1>
<ul>
<li>The creatures are <b>not alive and not conscious</b>. They are small programs. Words like "want" or "try" in this Guide are shortcuts.</li>
<li>Creatures in a crowd are not necessarily <b>cooperating</b>; they may all be near the same food.</li>
<li>One world is one story. To claim something is generally true, test it with <b>several seeds</b>.</li>
<li>Something happening after your change does not prove your change <b>caused</b> it. Compare with the same seed without the change.</li>
<li>The biology chapters describe real organisms; the game keeps their looks and broad lifestyles, not their real chemistry.</li>
<li>Results repeat exactly on the same browser. Different browsers may round numbers slightly differently.</li>
</ul>` }
];
