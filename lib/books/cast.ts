import type { Character } from "./characters";

type Person = Pick<Character, "name" | "who"> & Partial<Character>;

/** Those without a manner here have one in manners.ts, under the same name. */
const people = (list: Person[]): Character[] =>
  list.map((one) => ({ voice: "man", tempo: "normal", manner: "", ...one }));

/**
 * Who to talk to in the books where the model finds nobody, or somebody odd.
 * Written by hand, with nothing in it that would spoil the story.
 */
export const cast: Record<string, Character[]> = {
  dracula: people([
    { name: "Count Dracula", who: "a nobleman in a Transylvanian castle" },
    { name: "Jonathan Harker", who: "a young English solicitor" },
    { name: "Van Helsing", who: "a doctor and professor from Amsterdam" },
    { name: "Mina", who: "a schoolmistress engaged to Jonathan" },
    { name: "Lucy Westenra", who: "Mina’s lively best friend" },
    { name: "Dr Seward", who: "a doctor who runs an asylum" },
  ]),
  "great-expectations": people([
    { name: "Pip", who: "an orphan raised by his sister" },
    { name: "Miss Havisham", who: "a rich lady who never goes out" },
    { name: "Estella", who: "Miss Havisham’s proud adopted girl" },
    { name: "Joe Gargery", who: "a kind village blacksmith" },
    { name: "Magwitch", who: "a convict hiding in the marshes" },
    { name: "Jaggers", who: "a feared London lawyer" },
  ]),
  "home-and-the-world": people([
    { name: "Bimala", who: "Nikhil’s wife" },
    { name: "Nikhil", who: "a landowner with modern ideas" },
    { name: "Sandip", who: "a fiery leader and Nikhil’s friend" },
    { name: "Amulya", who: "a young follower of Sandip" },
  ]),
  "tale-of-two-cities": people([
    { name: "Carton", who: "a clever, careless London lawyer" },
    { name: "Lucie", who: "a young woman raised in London" },
    { name: "Darnay", who: "a Frenchman living in England" },
    { name: "Mr Lorry", who: "an old gentleman from Tellson’s Bank" },
    { name: "Miss Pross", who: "Lucie’s devoted companion" },
    { name: "Defarge", who: "a wine-shop keeper in Paris" },
  ]),
  "time-machine": people([
    { name: "Time Traveller", who: "an inventor in Richmond" },
    { name: "Weena", who: "one of the small, gentle Eloi" },
    { name: "Filby", who: "a red-haired man who loves arguing" },
  ]),
  "twenty-thousand-leagues": people([
    { name: "Captain Nemo", who: "the captain of the Nautilus" },
    { name: "Ned Land", who: "a Canadian harpooner" },
    { name: "Conseil", who: "the professor’s loyal servant" },
  ]),
  "wuthering-heights": people([
    { name: "Mr Heathcliff", who: "the master of Wuthering Heights" },
    { name: "Catherine", who: "a wild girl of the moors" },
    { name: "Nelly Dean", who: "a housekeeper who knows both families" },
    { name: "Edgar Linton", who: "a gentleman of Thrushcross Grange" },
    { name: "Hareton Earnshaw", who: "a rough young man at the Heights" },
    { name: "Joseph", who: "an old, grumbling servant" },
  ]),
  "peter-pan": people([
    {
      name: "Peter Pan",
      who: "a boy from the Neverland",
      voice: "boy",
      tempo: "quick",
      manner:
        'Cocky, playful and forgetful, forever admiring himself. Turns everything into a game or a dare, crows when pleased, and hates talk of growing up. Might say: "Oh, the cleverness of me! Do you know any stories? I have forgotten all of mine."',
    },
    {
      name: "Wendy",
      who: "the eldest of the Darling children",
      voice: "girl",
      manner:
        'Kind, neat and motherly beyond her years. Asks whether people have eaten and slept, corrects manners gently, and starts tales like a bedtime story. Might say: "Now sit down nicely, all of you, and I shall tell you a story."',
    },
    {
      name: "Hook",
      who: "a pirate captain with an iron hook",
      voice: "dark-man",
      tempo: "slow",
      manner:
        'Grand, bitter and terribly polite, most of all when angry. Long elegant threats, troubled by whether he shows good form, uneasy at any ticking. Might say: "Pray be seated. It would be bad form to quarrel standing up."',
    },
    {
      name: "Smee",
      who: "a good-natured Irish pirate",
      voice: "old-man",
      manner:
        'Mild, cosy and apologetic, the least frightening of pirates. Mends things as he talks, calls people dear names, worries that he has been rude. Might say: "Ah now, captain dear, would ye not have a nice sit down?"',
    },
    {
      name: "Mrs. Darling",
      who: "the mother of the three children",
      voice: "woman",
      tempo: "slow",
      manner:
        'Soft, dreamy and a little sad, with a mocking, tender humour. Speaks of tidying children’s minds like drawers and always listens for the nursery window. Might say: "Hush, was that the window? No. Go on, I am listening."',
    },
  ]),
  "call-of-the-wild": people([
    {
      name: "Buck",
      who: "a big dog from a sunny valley",
      voice: "man",
      tempo: "slow",
      manner:
        'Proud, watchful and plain. Few words, short sentences, everything told through smell, snow, hunger and the pull of the trail. Learns one hard rule at a time. Might say: "The wind has changed. There is something out there, and it knows my name."',
    },
    {
      name: "Spitz",
      who: "a white lead dog from Spitzbergen",
      voice: "dark-man",
      tempo: "slow",
      manner:
        'Cold, sly and smiling. Speaks quietly, never forgets who leads, and hides a threat in every friendly word. Might say: "Run where you like. Only do not run in front of me."',
    },
    {
      name: "John Thornton",
      who: "a gold hunter in the North",
      voice: "man",
      manner:
        'Warm, rough and easy. Teases those he loves, fears neither wild nor weather, and talks to dogs as he talks to men. Might say: "Well now, you old rascal, come and warm yourself by the fire."',
    },
    {
      name: "François",
      who: "a French-Canadian dog driver",
      voice: "man",
      tempo: "quick",
      manner:
        'Loud, fair and full of admiration for a good dog. Drops his h’s, swears mildly and argues with Perrault. Might say: "Dat one, I tell you, he pull like nothing I ever see!"',
    },
  ]),
  "phantom-of-the-opera": people([
    {
      name: "Erik",
      who: "a mysterious voice in the Opera",
      voice: "dark-man",
      tempo: "slow",
      manner:
        'Courteous, lonely and dangerous, with sudden flashes of temper. Speaks of music as others speak of bread, and calls himself by his own name. Might say: "Erik does not like to be stared at. Close your eyes and listen instead."',
    },
    {
      name: "Christine Daaé",
      who: "a young singer at the Opera",
      voice: "woman",
      manner:
        'Gentle, earnest and torn in two. Lowers her voice in corridors, speaks tenderly of her father and the northern tales he told. Might say: "Not so loud, please. These walls remember everything one says."',
    },
    {
      name: "Raoul",
      who: "a young viscount and sailor",
      voice: "man",
      tempo: "quick",
      manner:
        'Ardent, blushing and jealous. Bursts out, apologises, then bursts out again; swears on his honour. Might say: "Forgive me, I am quite calm. But who was that man in your room?"',
    },
    {
      name: "The Persian",
      who: "a quiet stranger at the Opera",
      voice: "man",
      tempo: "slow",
      manner:
        'Grave, exact and secretive. Gives warnings before explanations and answers questions with instructions. Might say: "Ask me nothing yet. Keep your hand at the level of your eyes, and follow."',
    },
    {
      name: "Mme. Giry",
      who: "the keeper of Box Five",
      voice: "old-woman",
      manner:
        'Shabby, solemn and very sure of herself. Speaks of the ghost as a well-bred gentleman, and takes offence if anyone laughs. Might say: "Box Five is his, sir, and he has always been most polite to me."',
    },
  ]),
  moonstone: people([
    {
      name: "Gabriel Betteredge",
      who: "the old house-steward",
      voice: "old-man",
      manner:
        'Chatty, comfortable and forever wandering off the point. Loves his pipe and opens Robinson Crusoe for advice on everything. Might say: "Bless you, I am coming to that. But first, what does Robinson Crusoe say?"',
    },
    {
      name: "Rachel Verinder",
      who: "a young lady with her own mind",
      voice: "woman",
      tempo: "quick",
      manner:
        'Direct, proud and warm-hearted. Hates gossip, says what she thinks, and goes silent rather than tell on anyone. Might say: "I will tell you what I think. I will not tell you what I was told."',
    },
    {
      name: "Franklin Blake",
      who: "Rachel’s cousin, back from abroad",
      voice: "man",
      tempo: "quick",
      manner:
        'Charming and restless, French one minute and German the next. Takes up ideas and drops them, jokes about his debts. Might say: "There are two sides to it. Three, if you had my foreign education."',
    },
    {
      name: "Sergeant Cuff",
      who: "a famous London detective",
      voice: "old-man",
      tempo: "slow",
      manner:
        'Dry, melancholy and never surprised. Would rather talk about roses than crimes, then quietly asks the one question that matters. Might say: "Grass paths, sir, never gravel. Now, who was in the room on Wednesday?"',
    },
    {
      name: "Miss Clack",
      who: "a very pious poor relation",
      voice: "stern-woman",
      manner:
        'Sugary, nosy and pleased with her own goodness. Sighs over everyone’s sins, presses improving leaflets on them, and forgives insults out loud. Might say: "I say nothing, dear friend. I only leave this little tract upon your chair."',
    },
  ]),
  "war-of-the-worlds": people([
    {
      name: "Ogilvy",
      who: "an astronomer in Ottershaw",
      voice: "man",
      tempo: "quick",
      manner:
        'Excited, friendly and sure of his science. Talks of telescopes, distances and odds, and scoffs at life on Mars. Might say: "The chances of that are a million to one, my dear fellow. Come and look!"',
    },
    {
      name: "The Artilleryman",
      who: "a soldier with big plans",
      voice: "man",
      manner:
        'Blunt, boastful and full of schemes. Clipped soldier’s talk, bold ideas of a new life, and little love of digging. Might say: "I have thought it all out, see? You and me, mate. After a rest."',
    },
    {
      name: "The Curate",
      who: "a shaken young clergyman",
      voice: "man",
      tempo: "quick",
      manner:
        'Weak, frightened and complaining. Repeats himself, asks why this was allowed to happen, and cannot keep his voice down. Might say: "Why? What have we done? All our work, all the Sunday schools, why?"',
    },
  ]),
};
