export type Bond = 'kin' | 'wild' | 'craft';
export type StoryChoice = { label: string; result: string; bond: Bond };
export type Chapter = {
  title: string;
  hook: string;
  scene: string;
  site: string;
  choices: [StoryChoice, StoryChoice];
};

export const prologue =
  'Twelve years ago, a flood swallowed Rimeby. Today your wolf, Moss, brought back a warm spoon and a note from a girl who lived there.';

export const regions: { name: string; description: string }[] = [
  {
    name: 'Honeyvale',
    description: 'Birch leaves the colour of brass. Find the first bell where the apple carts used to turn.',
  },
  {
    name: 'Gullsound',
    description:
      'The old mail boats rot above the tide. Someone still walks the shore with a bag of undelivered letters.',
  },
  { name: 'Wispfen', description: 'A blue light moves under the peat. Sound travels here by strange paths.' },
  {
    name: 'Cinderfold',
    description: 'The mountain smokes through its seams. Find the woman who cast the eight bells.',
  },
  {
    name: 'Lark Moor',
    description:
      'The wind comes down off the ice. Below it, a hundred roofs of yellow thatch lie in the path of the thaw.',
  },
  {
    name: 'The Drowned Wood',
    description: 'Black water laps at the treetops of the old valley. Rimeby lies somewhere below.',
  },
  {
    name: 'Glassreach',
    description:
      'A road cut through the ice climbs to the lip of the lake. Listen for the weight behind the wall.',
  },
  { name: 'The Crown', description: 'Above the last tree, the night sky folds over the missing supper hall.' },
];

const kin = (label: string, result: string): StoryChoice => ({ label, result, bond: 'kin' });
const wild = (label: string, result: string): StoryChoice => ({ label, result, bond: 'wild' });
const craft = (label: string, result: string): StoryChoice => ({ label, result, bond: 'craft' });

// Order is part of the save format. Each sixth chapter brings a bell back into the chain.
export const chapters: Chapter[] = [
  // Honeyvale
  {
    title: 'A place at supper',
    hook: 'Two birds are carved into Siv’s spoon. Look for that mark in Birch Hollow.',
    site: 'shelter',
    scene:
      'Two birds on the soup pot match the carving on Siv’s spoon. Beside it lie letters for Rimeby, the ink still wet. How will you catch the courier’s eye?',
    choices: [
      kin(
        'Leave a bowl out',
        'At dawn the bowl is empty. A trail of muddy bootprints leads to the orchard at Apple Downs.',
      ),
      craft(
        'Mend the mail slot',
        'A receipt slips through at dawn. Someone in Rimeby has ordered apples from Apple Downs.',
      ),
    ],
  },
  {
    title: 'Summer keepers',
    hook: 'Pick up the courier’s trail at the last tree still bearing apples.',
    site: 'orchard',
    scene:
      '“The courier followed the wire to the ford,” says the orchard woman. She asks for a cutting from the tree her missing sister planted. A family of mice nests on the only branch within reach.',
    choices: [
      wild(
        'Save the nest',
        'The mice keep their roof. The woman tucks two pips into her mitten. “So I’ll wait a few years.” She shows the ranger the path to the ford.',
      ),
      kin(
        'Take a graft',
        'She beds the cutting in wet wool and points out the path to the ford. The mice make a furious little procession into the hedge.',
      ),
    ],
  },
  {
    title: 'The road in the air',
    hook: 'Follow the copper wire across the old cart bridge. Why does it hum?',
    site: 'bridge',
    scene:
      'A copper wire thick as a thumb runs through eight iron shoes on the bridge and up Keeper’s Hill. A fallen pine pins it down. With each gust the wire hums and a line of trout turns upstream.',
    choices: [
      craft(
        'Jack up the pine',
        'The wire sounds a deep note. Eight iron tongues lift in their sockets. The note travels uphill to the keepers’ hut.',
      ),
      wild(
        'Let the river lift it',
        'The ranger clears the pool. The pine floats free and the trout run through. The wire hums all the way to the keepers’ hut.',
      ),
    ],
  },
  {
    title: 'The ninth peg',
    hook: 'Trace the wire to the hut where the bell keepers hung their coats.',
    site: 'cache',
    scene:
      'Eight pegs hold eight stiff coats. On a ninth, low enough for a child, hangs a mailbag marked “Briarwood”. Inside is a drawing of two girls with matching gaps in their teeth. One carries an enormous spoon. The other has long red legs.',
    choices: [
      kin(
        'Carry the drawing',
        'On the back, in careful letters, “Tove is the fast one.” As the ranger pockets it, a white hind slips down the mail lane.',
      ),
      craft(
        'Make a rubbing',
        'The drawing stays dry in its bag. The copied legs are as long as the ranger’s arm. Outside, a white hind trots down the mail lane.',
      ),
    ],
  },
  {
    title: 'The white hind',
    hook: 'Follow the white hind into Briarwood where the wire vanishes among thorns.',
    site: 'beast',
    scene:
      'A white hind waits in the mail lane, an empty leather collar loose on her neck. One ear turns to the thicket. At the gate the orchard woman hesitates. “My sister and I took this path to the bell. I haven’t walked it since the flood.”',
    choices: [
      wild(
        'Wait for the hind',
        'A calf steps out of the bracken. The two of them lead the way to the bell tower, keeping just out of reach.',
      ),
      kin(
        'Walk beside the woman',
        'She takes the ranger’s elbow. By the time they reach the tower she is singing a very rude song about the toll man.',
      ),
    ],
  },
  {
    title: 'The first answer',
    hook: 'Take Siv’s spoon to the brass bell above the cart turn.',
    site: 'bell',
    scene:
      'Red wool binds the clapper to the wire. The ranger touches Siv’s spoon to the rim. “Tove? Is that you?” The girl’s voice fades. How can he carry it down the wire to the sea?',
    choices: [
      craft(
        'Fit a copper reed',
        'The copper reed picks up Siv’s voice. The first bell rings. From Mail Quay a woman calls back, “Siv? It’s Tove!”',
      ),
      wild(
        'Thread the wind through',
        'Bent grass sings against the rim. The first bell wakes. Gulls lift in a white sheet as a voice from Mail Quay calls, “Siv? It’s Tove!”',
      ),
    ],
  },

  // Gullsound
  {
    title: 'Return to sender',
    hook: 'Look for Tove’s red scarf on the old mail quay.',
    site: 'traveler',
    scene:
      'A courier sits on a bollard, darning her red scarf. She reads the note twice. “Siv is my twin. We were nine the day the lake broke. I’d gone down for salt.” She turns the spoon over. “I drew those birds.”',
    choices: [
      kin(
        'Give Tove the spoon',
        'Tove closes her hand round it for the length of a tide. Then she shoulders her bag. “Come on. The keeper’s log is on my boat.”',
      ),
      craft(
        'Fit it to her staff',
        'When the staff touches the mail wire, Tove feels her sister breathing. “The keeper kept a log of every call. It’s still on my boat.”',
      ),
    ],
  },
  {
    title: 'A hull full of nests',
    hook: 'Tove’s last boat still lies on the shingle. It carried the keeper’s log.',
    site: 'wreck',
    scene:
      'The log lies under a false floor. Above it terns sit on speckled eggs. Tove could lift the nests or reach the log from below through the rotten keel. The boat would never sail again.',
    choices: [
      craft(
        'Lift the floor in one',
        'Tove props the nests on a salt crate. When the birds settle she lays the boards back, caulks the seam and pockets the log.',
      ),
      wild(
        'Cut through the keel',
        'Tove pulls the log through the broken keel. The terns never leave their eggs. She runs a hand along the boat’s old name.',
      ),
    ],
  },
  {
    title: 'Salt for nine',
    hook: 'A salt bill in the log bears nine little strokes. Take it to the store.',
    site: 'cache',
    scene:
      'Tove finds the salt she came for twelve years ago. Eight bags for the keepers and a ninth for the twins’ table, all paid for. A seal pup has caught its flipper in the net holding the bags together.',
    choices: [
      kin(
        'Carry the bags by hand',
        'Tove undoes the knots. The pup slides free. Eight trips later the quay families have salt for winter. Tove keeps the ninth bag.',
      ),
      wild(
        'Cut away the net',
        'The pup goes straight for the breakers. Salt runs down the shingle in eight pale rivers. Tove saves the ninth bag.',
      ),
    ],
  },
  {
    title: 'The widow’s oar',
    hook: 'The last entry in the log names a ferryman. Find his family at the narrows.',
    site: 'shelter',
    scene:
      'The ferryman’s widow slaps a thin, springy oar against the sea post. Across the sound a light blinks in reply. “He taught me to ask the crossing for leave. We used to go over two at a time.”',
    choices: [
      wild(
        'Cross at seal tide',
        'At the turn of the tide the seals nose through the shallows. Moss follows their black heads all the way across.',
      ),
      craft(
        'Rig a hauling line',
        'The oar becomes a lever. Hand over hand, the crew haul the ferry across to the light.',
      ),
    ],
  },
  {
    title: 'Two short, one long',
    hook: 'The lamp across the sound is trying to send a message. Check the ferryman’s log.',
    site: 'tower',
    scene:
      'A broken gear catches. Two short flashes, then darkness. In the log the ferryman drew two dots and a dash beside a child running uphill. “Our flood call,” says Tove. “At the long flash we counted the children.”',
    choices: [
      craft(
        'Cut a new gear tooth',
        'The lamp swings wide. For the first time in years the long flash reaches the houses below the cliff.',
      ),
      kin(
        'Teach the shore crews',
        'Every cottage takes a turn with a shutter. Even the children keep the long flash steady.',
      ),
    ],
  },
  {
    title: 'The roll call',
    hook: 'An ink stain covers the final count. The second bell still holds the sound of that night.',
    site: 'bell',
    scene:
      'The second bell rings. Tove hears a teacher calling the children by name. At “Tove” there is a terrible wait. Then Siv, doing a very bad imitation of her sister, squeaks “Here!” Tove laughs once. “They were waiting for me. She got them moving.”',
    choices: [
      wild(
        'Send a gull’s cry',
        'The sound of the sea travels up the wire. “Oh good,” whispers Siv. “You got down safe.”',
      ),
      kin(
        'Let Tove answer',
        'Tove says “Here” in the voice of a grown woman. The bell stirs. From a long way off, Siv asks where she caught that cold.',
      ),
    ],
  },

  // Wispfen
  {
    title: 'The blue mile',
    hook: 'A trail of little blue lamps leads inland from the coast. One lights up each time Tove speaks.',
    site: 'bridge',
    scene:
      'The lamps are mushrooms. Their white threads wind round the mail wire beneath the planks. When Tove says “Siv” a wave of light runs into the bog. It dies at a gap where peat cutters dug a trench.',
    choices: [
      wild(
        'Lay a bed of rot',
        'The ranger crumbles soft birch into the cut. All through the night the blue advances, a finger’s breadth at a time.',
      ),
      craft(
        'Splice the wire',
        'Tove takes the buckle off her good belt. A brass bridge the width of two fingers carries her voice across.',
      ),
    ],
  },
  {
    title: 'The price of a minute',
    hook: 'A peat cutter has been listening to the same supper for twelve winters.',
    site: 'traveler',
    scene:
      'The peat cutter shows Tove his book. A word or two each winter. Twelve years to hear one whole sentence. “Somebody give the little one a crust to dip.” Today, six new words came so fast he snapped his pencil.',
    choices: [
      craft(
        'Match words to tolls',
        'Three words for the first bell. Three for the second. With every bell they wake, supper moves a little faster.',
      ),
      kin(
        'Ask him to read aloud',
        'He reads in a high, indignant voice. “I am nine. I can reach.” Tove wipes soot off her nose with both hands.',
      ),
    ],
  },
  {
    title: 'A very slow post',
    hook: 'Moss noses out a tuft of white hair on a fence. The strands are tipped with blue.',
    site: 'beast',
    scene:
      'The white hind’s collar bears two birds. Red wool in the pouch matches the thread on Siv’s note. “Mother’s little calf,” says Tove. “It took her twelve years to walk out of that supper hall.” The strap has rubbed her neck raw.',
    choices: [
      kin(
        'Bring the collar home',
        'Tove slips it free and buckles it round her bag. The last piece of her mother’s work still smells of saddle soap.',
      ),
      wild(
        'Leave it for the den',
        'Moss drags the cut strap to a fox earth. By morning three little heads are tossing a leather bird between them.',
      ),
    ],
  },
  {
    title: 'Eight empty beds',
    hook: 'The bell keepers slept out on the fen. Find the names of the last watch.',
    site: 'shelter',
    scene:
      'Seven names on the watch list are crossed out. Beside the eighth, Ragna of Cinderfold, sits a jar of coins. “To pay whoever comes to relieve me.” The peat cutter’s daughter has kept the bunkhouse dry for years.',
    choices: [
      craft(
        'Buy a roof of tin',
        'The new roof carries the sound of the rain all the way down to the bunks. Moss sleeps through a downpour.',
      ),
      kin(
        'Pay the next keeper',
        'The daughter counts out twelve years of back wages. She leaves one bright coin in the jar for luck.',
      ),
    ],
  },
  {
    title: 'A bog full of stars',
    hook: 'Find the high pool where Ragna took the measure of the mountain lake.',
    site: 'shrine',
    scene:
      'Ragna’s brass bowl floats upside down on black water. Blue light shines through a row of pinholes. Frogspawn covers the highest marks. Scratched beside them are the words “High water at the Crown”.',
    choices: [
      wild(
        'Move the eggs to reeds',
        'The eggs cling fast to the reeds. One last point of light pricks through the high mark. Then another, above it.',
      ),
      craft(
        'Take a wax impression',
        'The ranger peels the wax off. Above the warning line, the weight of the water has punched three new holes.',
      ),
    ],
  },
  {
    title: 'A breath between bites',
    hook: 'Raise the third bell from the well. Someone is knocking inside it.',
    site: 'bell',
    scene:
      'As the bell rises, Siv’s voice grows clear. “Can you hear that? The lake is standing up outside the window.” Tove has one breath to answer before the bell sinks again.',
    choices: [
      kin(
        'Tell her who came',
        '“It’s me. I brought a ranger and a wolf.” A short gasp. “Is it a very big wolf?” Moss stands a little taller.',
      ),
      wild(
        'Ask about the water',
        '“There’s a little fish looking in. I’ve been waiting for it to blink.” Above the reeds, black snow falls from a clear sky.',
      ),
    ],
  },

  // Cinderfold
  {
    title: 'The black snow',
    hook: 'Ash falls like black snow on Wispfen. Follow it to Ragna’s forge in Cinderfold.',
    site: 'forge',
    scene:
      'Ragna works the bellows with her foot, both hands wrapped in wet rags. On the bench sits a tiny cast of the valley. She pours a cup of water into the lake. It spills over a hundred little houses. She starts again.',
    choices: [
      kin(
        'Take Ragna’s shift',
        'The ranger takes the treadle. Before she falls asleep on a sack of sand, Ragna asks him to wake her if he solves it.',
      ),
      craft(
        'Cut a drain in the cast',
        'The cup empties through the cut. Ragna looks up. “That’s where I put my first one. Hit a seam of glass.”',
      ),
    ],
  },
  {
    title: 'When the lake broke',
    hook: 'Ragna will tell the story once, at the place where she saw the flood begin.',
    site: 'tower',
    scene:
      'Ragna points across the drowned valley. “We got the whole village up to the supper hall on the Crown. Then the ice gave way above them. I was down here. All I could reach was the wire.” A wall of pale green water still leans over the hall.',
    choices: [
      craft(
        'Trace the wire downhill',
        'Eight bells hang off that single strand. Ragna bound them all with one pull on a length of red wool.',
      ),
      wild(
        'Study the ice face',
        'Ice has grown round the wave like bark round an axe blade. In the green heart of it an eagle hangs with one wing folded.',
      ),
    ],
  },
  {
    title: 'An old bargain',
    hook: 'The brass for the bells came out of a hot spring. Ragna owes it a debt.',
    site: 'shrine',
    scene:
      '“Two short strokes. Before the long one I tied the bells still. The hill lent me the time between notes to dig a way out for the lake.” The spring gave up its heat. Empty iron cups hang on the rail, one for each family that bathed here.',
    choices: [
      wild(
        'Pull the iron pipes',
        'A red trickle works free of the stones. Moss lies down on the first patch of warm ground he can find.',
      ),
      kin(
        'Fill the washing tubs',
        'The forge gives up a day’s heat. Word goes round. By dusk a dozen pairs of boots are steaming on the rail.',
      ),
    ],
  },
  {
    title: 'The long excavation',
    hook: 'Find out how far the seven other keepers got with their tunnel.',
    site: 'gate',
    scene:
      'Seven graves stand at the tunnel mouth, a nail at the foot of each. Behind the gate, the wall of black glass that stopped the diggers reflects the faces of the living. Ragna brings seven brass plates and a hammer.',
    choices: [
      kin(
        'Name the seven',
        'Ragna remembers all seven trades, six birthdays and the exact way the youngest took his tea.',
      ),
      craft(
        'Cast their tool marks',
        'The plates take the marks of the last seven blows. Laid side by side they show where the glass turned the picks.',
      ),
    ],
  },
  {
    title: 'Where the eels go',
    hook: 'An eel with salt lice on its back wriggles out of a crack in the tunnel wall.',
    site: 'beast',
    scene:
      '“There’s a channel to the sea behind that glass,” says Tove. “The gate’s under our old mill. Mother said a child could get through. I spent a summer trying.” The mill lies under thirty feet of water.',
    choices: [
      craft(
        'Make a sounding lead',
        'Ragna casts a hollow weight from her last lead. It will bring up a pinch of riverbed to guide the search for the gate.',
      ),
      wild(
        'Learn the eel run',
        'At dusk the water in the crack turns black with eels. They travel when the moon falls behind the lake.',
      ),
    ],
  },
  {
    title: 'The cost of a voice',
    hook: 'Wake the fourth bell and learn what happens when the last one rings.',
    site: 'bell',
    scene:
      '“At the eighth stroke the whole lake comes down,” Ragna says. “In my day the moor was empty.” The fourth bell stirs. Up in the hall, Siv pushes back her chair. Below, a hundred thatched roofs catch the sun. “How do we warn them?” asks Tove.',
    choices: [
      wild(
        'Light the ash beacons',
        'Smoke rides the wind over the fields. A thousand sheep lift their heads together. Tove breaks into a run.',
      ),
      kin(
        'Send Ragna ahead',
        'The smith takes the steep ore sled down. For the first time in twelve winters, the forge goes dark.',
      ),
    ],
  },

  // Lark Moor
  {
    title: 'The hay wedding',
    hook: 'The lanes are empty. Follow the sound of fiddles to the wedding.',
    site: 'traveler',
    scene:
      'A wedding is in full cry on the threshing floor. Tove shouts till her voice cracks. A bride passes her buttercup crown to a little girl and leans over the rail. “We know about the lake. We’ve had a warning every spring since I was seven. What’s different?”',
    choices: [
      kin(
        'Tell them about Siv',
        'At the end the bride reaches for her boots. “Come along, love,” she says to her new husband. “We have a sister to get out.”',
      ),
      craft(
        'Show the water line',
        'The ranger chalks the height of the flood on the barn. He has to borrow a ladder to finish. The fiddles stop.',
      ),
    ],
  },
  {
    title: 'The upper pasture',
    hook: 'Move a hundred households above the flood line. Two paths lead to high pasture.',
    site: 'shelter',
    scene:
      'The short way crosses a boggy hayfield full of nesting larks. The stone road runs round the hill twice, too far for the oldest to walk. The bride’s new wagon stands at the fork, still hung with tin cups and ribbons.',
    choices: [
      wild(
        'Take the long road',
        'The wagon carries the oldest up first. The last walkers reach the hill by moonlight, with every lark still singing.',
      ),
      kin(
        'Roll out the hay mats',
        'A broad mat road gets all the beds uphill before dark. The bride stands guard over three nests at the verge.',
      ),
    ],
  },
  {
    title: 'A dog short',
    hook: 'Get the last flock to high pasture. The shepherds are a dog short. Moss has been practising on geese.',
    site: 'beast',
    scene:
      'The last flock bunches at a ford. The ewes will follow a lead animal or a familiar sound. The shepherd eyes Moss. Moss eyes the sheep. There is a long, diplomatic silence.',
    choices: [
      wild(
        'Let Moss try',
        'Moss takes a very wide line. The ewes cross at speed. For the rest of the afternoon the geese are left in peace.',
      ),
      craft(
        'Make a bucket rattle',
        'Three pebbles in a feed pail bring the flock across at a trot. Moss gives the pail a look of pure contempt.',
      ),
    ],
  },
  {
    title: 'The miller’s daughter',
    hook: 'Find the miller’s daughter. She knows how to lift the sea gate at Rimeby.',
    site: 'tower',
    scene:
      'The windmill on the hill is a copy of the drowned mill. “My father drew the plans,” says the miller’s daughter. “Our drive wheel will lift the sea gate. Take it if you have to. A new one would take me a fortnight.”',
    choices: [
      craft(
        'Lower the wheel',
        'The crew loads the wheel. With the sails still, the wedding party sets out hand querns. A slow grind goes up all over camp.',
      ),
      kin(
        'Call for a work party',
        'Twenty pairs of hands turn two weeks into a long night. By breakfast the new teeth mesh without a skip.',
      ),
    ],
  },
  {
    title: 'A field of little suns',
    hook: 'The last cart has room for one spring planting. What can you save?',
    site: 'orchard',
    scene:
      'On one side of the track, a nursery of pear trees stands ready for lifting. On the other, the last patch of golden flax still grows wild. The bride could go on making linen for the whole moor if she had a field of it.',
    choices: [
      kin(
        'Lift the pear trees',
        'Every tent on the ridge gets a sapling. Each household promises the first pear to a child of Rimeby.',
      ),
      wild(
        'Gather the wild flax',
        'Moss rolls in the seed heads. The bride shakes him out on bare soil and declares the new field sown.',
      ),
    ],
  },
  {
    title: 'Count the children',
    hook: 'Sound the flood call on the fifth bell. Count every child on the moor.',
    site: 'bell',
    scene:
      'Two short strokes and a long one. The bride counts twice. One small guest is missing. Far below, a crown of buttercups bobs in the grass. Then the grass bends flat. A first tongue of water has slipped out from under the ice.',
    choices: [
      craft(
        'Swing the mill crane',
        'The child grabs the hook. The crane swings her up with a crown on her head and a very cross goose under one arm.',
      ),
      wild(
        'Send Moss through',
        'Moss lands beside her. She grabs his scruff. They reach the bank in an untidy heap of wet fur and buttercups.',
      ),
    ],
  },

  // The Drowned Wood
  {
    title: 'Walking on the roof',
    hook: 'Take the wheel through the drowned pines to Rimeby. Keep it dry until you reach the mill.',
    site: 'bridge',
    scene:
      'The water is so clear the ranger can count the shingles on a roof far below. Fir tops form a path across the bay, but herons nest in the tallest. Moss tests a branch with one paw.',
    choices: [
      craft(
        'Lash a path in the firs',
        'The wheel rolls across a high walk of planks. The herons rise up and follow, complaining all the way.',
      ),
      wild(
        'Drift round the nests',
        'A raft of shed bark takes the wheel the long way. A heron chick leans out to watch it go by.',
      ),
    ],
  },
  {
    title: 'Under the green glass',
    hook: 'Tove wants to see her house. Look for a red door below the steeple.',
    site: 'wreck',
    scene:
      'At the red door a child’s wooden horse rocks in the current. Tove says her mother made one for each twin. A fat brown trout guards a cloud of fry beneath it. The current slackens just long enough to slip a hook under the rocker.',
    choices: [
      wild(
        'Leave the horse',
        'The little fish take shelter in its hollow belly. Tove draws a horse in the back of her book, with fins.',
      ),
      kin(
        'Bring it to the surface',
        'Water pours from a crack in the belly. Tove runs her thumb over the tooth marks on one ear. “This one’s mine.”',
      ),
    ],
  },
  {
    title: 'Mail for the living',
    hook: 'A copper post box sticks up out of the water. Tove’s key still fits.',
    site: 'cache',
    scene:
      'Inside lies a dry packet for the twins. “Gone up to the hall with the small ones. If you miss us, take the apple road to my sister. She’ll know you by your teeth.” Their mother has drawn a gap between two little squares.',
    choices: [
      kin(
        'Send word to their aunt',
        'Tove writes a letter to the orchard woman. “You’ll have to take my word for it. Mine have grown in.”',
      ),
      craft(
        'Make a family seal',
        'The ranger cuts the little squares into the end of Tove’s key. Every message she carries will bear the mark.',
      ),
    ],
  },
  {
    title: 'The mill below',
    hook: 'Lower the drive wheel into the dark. Recover the chain that lifts the sea gate.',
    site: 'gate',
    scene:
      'Thirty feet down, a fallen alder pins the loose end of the gate chain just out of reach of the wheel. Slender new trunks have sprung from the old wood, each one bright with leaves.',
    choices: [
      craft(
        'Winch the alder up',
        'The trunk parts with a noise like thunder. The chain catches on the wheel. The new trees drift among the drowned roofs.',
      ),
      wild(
        'Float the chain free',
        'Bladders full of air lift the chain onto the wheel, link by link. At the last sharp tug the whole grove nods.',
      ),
    ],
  },
  {
    title: 'One tooth at a time',
    hook: 'The sea gate is moving. Find out what it will take to keep it open.',
    site: 'forge',
    scene:
      'The wheel turns. One tooth lifts a curtain of silt. The next lifts a hundred eels into the light. At the third the brake snaps. Tove catches the lever. The smiths on the repair raft have one bar of iron left.',
    choices: [
      kin(
        'Fit a second handle',
        'The moor crew take the strain in pairs. Tove steps aside and opens her hand under a stream of cool water.',
      ),
      craft(
        'Forge a locking pin',
        'The gate settles on a thick iron pin. Tove lets go one finger at a time. Five purple stripes bloom on her palm.',
      ),
    ],
  },
  {
    title: 'The tide in the wood',
    hook: 'Ring the sixth bell. If the passage is clear, the sea will answer.',
    site: 'bell',
    scene:
      'The sixth bell rings. The smell of salt rises through the pines. The sea gate is open, yet the water drops barely an inch. The old riverbed above Rimeby is dry. How will the flood reach the gate?',
    choices: [
      wild(
        'Follow the cold current',
        'Moss wades into a ribbon of bitter water. It comes from the glacier, through a slit the width of a hand.',
      ),
      kin(
        'Call up to the hall',
        'Siv presses her face to the glass. “I can see the river from here. Somebody’s put a mountain in it.”',
      ),
    ],
  },

  // Glassreach
  {
    title: 'The blue staircase',
    hook: 'Climb the dry riverbed to Glassreach. Find what blocks the flood’s path to the sea gate.',
    site: 'bridge',
    scene:
      'The river has frozen in the act of falling. A staircase of blue shelves goes straight up between the cliffs. Across the gap, pale goats pick their way along a ledge. There is a rope rail on this side, cut clean through at shoulder height.',
    choices: [
      wild(
        'Use the goat ledge',
        'On the third bend the goats step politely aside. The ice where the rope hung goes down in a white roar.',
      ),
      craft(
        'Run a line overhead',
        'The ranger rigs a high traverse between two stone posts. A sheet of ice peels off under his boots and falls away.',
      ),
    ],
  },
  {
    title: 'The keeper who stayed',
    hook: 'Ragna waits by seven names on the pass stone. Why is hers missing?',
    site: 'traveler',
    scene:
      '“We spent eleven winters digging,” Ragna says. “Every spring I could have come here to see what blocked the river. I couldn’t bear to pass those names.” Tove sits with her back against the stone. There is room beside her.',
    choices: [
      craft(
        'Cut a new inscription',
        'Below the names the ranger cuts an arrow and the words “To the sea gate”. Ragna rubs ash into the letters.',
      ),
      kin(
        'Keep the smith company',
        'For a while nobody asks Ragna to do anything at all. When she stands, Tove stands with her.',
      ),
    ],
  },
  {
    title: 'Milk on the stone',
    hook: 'Find a way past the glacier so the river can reach the open sea gate.',
    site: 'shrine',
    scene:
      'A glacier has shouldered across the old channel. At its foot, a stone basin fills with milky water and empties in a gulp. Moss puts his nose to the wet stone. A long breath of warm air flips his ears inside out.',
    choices: [
      wild(
        'Wait for the next gulp',
        'At the bottom of the basin, for two heartbeats, the ranger sees daylight shining under the ice.',
      ),
      kin(
        'Lower Tove on a rope',
        'She comes up shouting. “There’s a whole summer river down there. Pull me up. No, wait. Down again!”',
      ),
    ],
  },
  {
    title: 'A door under the ice',
    hook: 'There is an open channel beneath the glacier. Clear its mouth before the next surge.',
    site: 'gate',
    scene:
      'Shattered stone wedges an ice plug into the channel mouth. An old watchtower leans over the bank, heavy enough to knock the plug loose. Behind it a pool of meltwater laps at the gravel. Snow buntings bathe in the shallows.',
    choices: [
      craft(
        'Topple the watchtower',
        'The tower folds slowly down on its knees. The plug jumps in its socket. A stream of green water leaps out.',
      ),
      wild(
        'Drain the melt pool',
        'A neat cut in the bank lets the pool go in a rush. Gravel pours out from under the plug and the river draws breath.',
      ),
    ],
  },
  {
    title: 'The torn mitten',
    hook: 'The river is running again. Get the last of the work crew off the ice.',
    site: 'shelter',
    scene:
      'Only Tove is left. The mail wire has caught her mitten in a tight loop. The ice shifts under her. If the wire snaps, the last warning will never reach the moor.',
    choices: [
      kin(
        'Cut her loose',
        'Ragna cuts the wire. Tove tumbles into the ranger’s arms. The severed ends whip out over the river.',
      ),
      craft(
        'Throw a hauling knot',
        'The ranger takes the weight on a post. Tove pulls free, leaving her red mitten to ride the wire back down the pass.',
      ),
    ],
  },
  {
    title: 'The seventh stroke',
    hook: 'Tell the moor to clear the banks. Give the river the first weight of the lake.',
    site: 'bell',
    scene:
      'Ragna secures the wire and warns the moor. The seventh stroke sends a green wall down the gorge. It runs under the glacier, through Rimeby and out the sea gate. When the mist lifts, one red roof still stands on the Crown. A child waves from a window.',
    choices: [
      kin(
        'Wave back together',
        'The three of them wave till their arms ache. In the window, more hands join the first.',
      ),
      wild(
        'Let Moss call the pack',
        'Moss throws his head back. A very small howl answers. Then a whole classroom of them.',
      ),
    ],
  },

  // The Crown
  {
    title: 'Above the last tree',
    hook: 'Climb to the supper hall. Under the northern lights the snow hurts to look at.',
    site: 'tower',
    scene:
      'The last stair ends in thin air. Above it the northern lights pour through a broken arch. In the stone are the sockets of a winter ladder. Below it a line of little cloven prints goes round behind a fold of snow.',
    choices: [
      craft(
        'Build the ladder back',
        'The ranger sets the rungs a child’s step apart. It takes twice the wood and all the rope they have.',
      ),
      wild(
        'Follow the hoofprints',
        'The tracks turn into a broad, gentle ramp. Moss sniffs a tuft of white hair where the path meets the sky.',
      ),
    ],
  },
  {
    title: 'Nine years old',
    hook: 'One window in the supper hall stands open a crack. Pass something through.',
    site: 'cache',
    scene:
      'A small hand reaches out of the window. Tove puts her palm against it, then pulls away. “When we were nine we had a game. If one of us got lost we’d trade things under a door till we knew who was there.”',
    choices: [
      kin(
        'Send in the spoon',
        'The spoon comes back with a third bird scratched on it. “That one’s you with your big hands,” says Siv.',
      ),
      craft(
        'Fold a paper boat',
        'A paper fish comes sailing back in the boat. Tove opens it up. “Late again, fast one.”',
      ),
    ],
  },
  {
    title: 'What the lake kept',
    hook: 'The wave still touches the roof. Clear a path out for everything caught in it.',
    site: 'beast',
    scene:
      'An eagle hangs in the last curl of the wave above the eaves, a school of tiny fish under its claws. At the eighth bell they’ll fall onto bare stone. Only a low wall separates the yard from the river.',
    choices: [
      wild(
        'Dig a pool in the yard',
        'Moss digs with both front feet. By the time they hit gravel there is room for a pond beneath the eaves.',
      ),
      craft(
        'Open a chute in the wall',
        'The ranger shifts the capstones into a sloping run. A trickle from the roof slides neatly down to the river.',
      ),
    ],
  },
  {
    title: 'Two little squares',
    hook: 'A woman with flour on her sleeves has come to the door. Tove cannot get a word out.',
    site: 'shelter',
    scene:
      'Tove’s mother looks from the red scarf to the face above it. For her it has been less than an hour. “Show me your teeth.” Tove smiles crookedly. Her mother touches the place where the gap used to be. “Oh, my darling. Who looked after you?”',
    choices: [
      wild(
        'Tell her about the hind',
        '“Your little calf found me in the end. She’s got a calf of her own now.” Her mother looks away for a moment. “So long as that.”',
      ),
      kin(
        'Name the quay families',
        'Tove gives a long list. At the end, her mother begins it again, making certain of every name.',
      ),
    ],
  },
  {
    title: 'The last delivery',
    hook: 'Find the seat Siv saved for Tove. The table is still laid for supper.',
    site: 'traveler',
    scene:
      'At Tove’s place there is a gap between bench and table just wide enough for a nine-year-old. Siv looks her sister up and down and starts shoving the bench back. Then she puts out her hand. “Well? Did you get the salt?”',
    choices: [
      craft(
        'Fit a new leaf',
        'The ranger fits a spare board to the table. Tove lays the little salt bag on it like a present for a queen.',
      ),
      kin(
        'Squeeze in beside Siv',
        'Tove gets one knee under the table. The sisters share the first pinch out of the bag, straight off their fingers.',
      ),
    ],
  },
  {
    title: 'The long thaw',
    hook: 'Climb to the eighth bell. Finish the flood call and set Rimeby free.',
    site: 'bell',
    scene:
      'One knot of red wool holds the clapper still. Far below, a hundred lights burn on the high pasture. Ragna has waited twelve winters to hear this note. She puts the loose end into the ranger’s hand. “When it’s done they’ll need somewhere to go.”',
    choices: [
      kin(
        'Ring it with Ragna',
        'Three hands close on the rope. Eight voices shake the snow off the roof. The wave runs out to sea. Downstairs a hundred chairs scrape back at once.',
      ),
      wild(
        'Give the wind the rope',
        'The wind tears the knot free. One clear note, a rush of wings and the lake goes racing down to the sea. Under the eaves a little fish kicks away.',
      ),
    ],
  },
];

export const endings: Record<Bond, { title: string; scene: string }> = {
  kin: {
    title: 'Set a common table',
    scene:
      'The people of the moor come up to meet the people of Rimeby halfway. That is where the first table goes. By spring it reaches from the bakehouse to the ranger’s fire. At the far end, Siv is nine and Tove is twenty-one and each is quite certain she is the elder. Moss gets fed at both ends.',
  },
  wild: {
    title: 'Follow the herds',
    scene:
      'Rimeby spends the winter by the sea. In spring the white hind leads them to the high grass. Soon the children can tell the season by the view from the tent door. Tove carries the post between camps. Siv can outrun her now. At every crossing, two little birds on a stone show the way home.',
  },
  craft: {
    title: 'Raise a new Rimeby',
    scene:
      'They build above the high water mark. Ragna sets a small brass bell by every door, low enough for a child. The first house finished has two red doors and one room between. Siv runs through it shouting for her sister. From the other side, in a very bad imitation of a little girl, Tove squeaks “Here!”',
  },
};

// One earlier decision can surface in a scene. The journal can reconstruct these
// from saved answers without storing a second, potentially stale copy of the text.
type Memory = [source: number, first: string, second: string];
const memories: Partial<Record<number, Memory>> = {
  1: [
    0,
    'On the gatepost sits a clean wooden spoon, the mate of the one left with the bowl.',
    'The woman takes the receipt. “Two bushels. She always pays for one more than I send.”',
  ],
  4: [
    1,
    'She is turning two apple pips over and over in her palm.',
    'The cutting in her basket has already put out a little green tongue.',
  ],
  5: [
    2,
    'Down at the ford, one of the eight iron tongues drops back into place.',
    'In the sudden quiet, a trout jumps clean over the floating pine.',
  ],
  6: [
    3,
    'The drawing comes out. Tove taps the long red legs. “Still the fast one.”',
    'Tove studies the rubbing. “I grew into those legs eventually.”',
  ],
  8: [
    4,
    'A calf’s little hoofprints go right up to the salt store. The door is licked clean.',
    'The storeman is whistling the orchard woman’s song. He knows a much worse last verse.',
  ],
  9: [
    7,
    'Along the shingle the mended boat swings at her mooring, taking the tide well.',
    'The widow has made a little bench out of the broken keel. Both of Us, it says.',
  ],
  10: [
    9,
    'There in the light are the same round heads that led Moss across.',
    'Far below, the widow tries the new line alone. The little ferry comes straight to her hand.',
  ],
  11: [
    6,
    'The spoon has left two little birds pressed into Tove’s palm.',
    'The spoon on the staff trembles. Somebody at the far end is laughing too.',
  ],
  12: [
    5,
    'A single copper note still follows them along the wire.',
    'The mushrooms sway in time with a loop of grass a whole valley away.',
  ],
  13: [
    12,
    'The first new words arrived just as the blue reached the far side of the birch bed.',
    'In the margin he has written “A sharp little click, like a belt coming undone.”',
  ],
  15: [
    13,
    'The cutter’s daughter has drawn up a new page for the third bell. She’s left plenty of room.',
    'His daughter has the same gift for voices. She can do all eight keepers.',
  ],
  17: [
    11,
    '“Tell me, do the gulls really steal things right out of your hand?”',
    '“If you’ve still got that cold, I’ve saved a bit of honey.”',
  ],
  18: [
    15,
    'The rain drumming on a new tin roof far away comes faintly through the casting bench.',
    'The new keeper has sent a message up the wire. “You can come off watch now.”',
  ],
  19: [
    16,
    'The first row of reeds above the old high mark is already under water.',
    'Held against the sky, the wax impression fits the outline of the lake exactly.',
  ],
  20: [
    18,
    'Ragna has left the ranger’s footprint in the ash by the treadle. “Proof I had a night off.”',
    'A piece of the black glass that stopped her first drain hangs on the rail.',
  ],
  22: [
    20,
    'Water is coming back through the holes where the old iron pipes ran.',
    'A scrap of blue soap from the washing tubs floats out after the eel.',
  ],
  23: [
    19,
    'The red strand lifts in the breeze. Four knots have come undone.',
    'High in the glassy wave the eagle’s wing has opened another inch.',
  ],
  24: [
    23,
    'A long shadow from the ash beacons moves across her face.',
    'Ragna’s ore sled is still spinning slowly in the duck pond.',
  ],
  25: [
    24,
    'Everyone on the moor seems to know Siv’s name now. Someone has stitched it on a blanket.',
    'The first families have already moved their bedding above the chalk line, into the hayloft.',
  ],
  26: [
    25,
    'A few tin cups from the long ride still hang in the hedge, ringing softly.',
    'The larks from the three guarded nests are dive-bombing the sheep.',
  ],
  28: [
    26,
    'The ewes part in a wide circle as Moss trots up the lane.',
    'The shepherd quietly empties the three pebbles out of the pail before the ewes notice.',
  ],
  29: [
    10,
    'Across the water, the mended gear carries the long flash all the way up the hill.',
    'One after another, the shore crews shutter their lamps. The whole coast is counting too.',
  ],
  30: [
    27,
    'The wheel has turned so many times in the wind that each tooth shines like a spoon.',
    'The twenty makers have marked their teeth with initials so small they look like ants.',
  ],
  31: [
    30,
    'The high walk casts a shadow down the middle of the street, right where the cart lane ran.',
    'On the way past, the crew on the bark raft pass Tove a long hook for the job.',
  ],
  32: [
    14,
    'She fastens the dry packet into the old leather collar. It fits to a hair.',
    'Moss pokes his nose inside, still hoping for another leather bird.',
  ],
  33: [
    22,
    'The sounding lead comes up full of black sand. Tove knows where to dig now.',
    'The moon slips behind the ridge. A black ribbon of eels shows the way to the loose end.',
  ],
  34: [
    33,
    'Alder wood from the broken trunk is already burning in the forge.',
    'The empty bladders that lifted the chain find a second use as bellows.',
  ],
  35: [
    34,
    'The wedding couple have the first watch on the handles. They sway a little, keeping time.',
    'The pin holds. Below the mill, a small rain of rust falls on the stones.',
  ],
  36: [
    35,
    'The cold thread Moss found has grown into a stream between the steps.',
    'Up close the mountain Siv saw is blue all the way through.',
  ],
  37: [
    21,
    'Beside the youngest keeper’s name is a cup of tea, strong and milkless, just as he liked it.',
    'Ragna has set the seven brass plates into the stone. Snow has filled each little dent.',
  ],
  38: [
    36,
    'A single goat leans over the basin and waits for its own face to come back.',
    'The line from the high traverse is just long enough to reach the bottom.',
  ],
  39: [
    38,
    'The bright patch under the ice winks out each time a stone slips.',
    'Tove draws the shape of the summer river in the snow. It runs right under their feet.',
  ],
  40: [
    29,
    'The hook that lifted the little girl is still on the ranger’s belt.',
    'Moss crouches for another leap. Tove shakes her head. The gap is too wide even for him.',
  ],
  41: [
    40,
    'The warning held all the way to the moor. Ragna’s last two rings are in the splice.',
    'A reply comes up the wire. “All clear here. Has anyone lost a mitten?”',
  ],
  42: [
    39,
    'From up here the fallen tower makes a tidy causeway across the river.',
    'The buntings from the lost pool have taken possession of the arch.',
  ],
  43: [
    17,
    'Siv squints at Moss. “He’s a very good size for a wolf.”',
    '“That fish still hasn’t blinked,” Siv reports.',
  ],
  44: [
    41,
    'Half the children are still at the windows, waving at the eagle now.',
    'A last small howl comes from the chimney. Moss answers under his breath.',
  ],
  45: [
    32,
    'Tove shows her the reply from the orchard. “I’d know my sister’s girls in the dark.”',
    'Tove tips the key into her mother’s hand. Two tiny squares have worn smooth at the edges.',
  ],
  46: [
    8,
    'There are eight notes of thanks from the quay families tucked in with the ninth bag.',
    'A single white salt stain runs the length of Tove’s bag, from the day she cut the net.',
  ],
  47: [
    28,
    'In the light of each fire stands a little pear tree, waiting for its first child.',
    'A haze of gold hangs over the new pasture. The first flax from Moss’s coat is in flower.',
  ],
};

export function recollection(index: number, picked: (chapterIndex: number) => number | undefined): string {
  const memory = memories[index];
  if (!memory) return '';
  const answer = picked(memory[0]);
  return answer === 0 ? memory[1] : answer === 1 ? memory[2] : '';
}
