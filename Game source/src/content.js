// ---------------------------------------------------------------------------
// Learning content: phonics order, words, sight words, numbers and voice lines
// Everything the child hears comes from here, so parents/teachers can edit it.
// ---------------------------------------------------------------------------

// spelling -> recorded sound
export const G2P = { s:'s',a:'a',t:'t',p:'p',i:'i',n:'n',m:'m',d:'d',g:'g',o:'o',c:'k',k:'k',ck:'k',e:'e',u:'u',r:'r',h:'h',b:'b',
  f:'f',l:'l',ll:'l',ss:'s',gg:'g',j:'j',v:'v',w:'w',x:'x',y:'y',z:'z',qu:'q',sh:'sh',ch:'ch',th:'th',ng:'ng',
  a_e:'ay',i_e:'eye',o_e:'oh',u_e:'you',ee:'ee',oa:'oh',ai:'ay',oo:'oo',ar:'ar',or:'or' }; // a_e = the magic e in cake: the two letters work as a team

// letter -> [level, keyword, picture]   The keyword is always said right after the sound: "sss... sun"
export const LETTERS = {
  s:[1,'sun','1f31e'], a:[1,'apple','1f34e'], t:[1,'tiger','1f42f'], p:[1,'pig','1f437'], i:[1,'insect','1f41e'], n:[1,'nose','1f443'],
  m:[2,'moon','1f319'], d:[2,'dog','1f436'], g:[2,'goat','1f410'], o:[2,'octopus','1f419'], c:[2,'cat','1f431'], k:[2,'kite','1fa81'],
  e:[3,'elephant','1f418'], u:[3,'umbrella','2602'], r:[3,'rocket','1f680'], h:[3,'hat','1f3a9'], b:[3,'ball','26bd'],
  f:[4,'fish','1f41f'], l:[4,'lion','1f981'], j:[4,'juice','1f9c3'], v:[4,'volcano','1f30b'], w:[4,'web','1f578'], x:[4,'fox','1f98a'],
  y:[4,'yo-yo','1fa80'], z:[4,'zebra','1f993'], qu:[4,'queen','1f478'],
  sh:[5,'shark','1f988'], ch:[5,'cheese','1f9c0'], th:[5,'thumb','1f44d'], ng:[5,'ring','1f48d'], ck:[2,'duck','1f986'],
  a_e:[8,'cake','1f370'], i_e:[8,'bike','1f6b2'], o_e:[8,'bone','1f9b4'], u_e:[8,'cube','1f9ca'],
  ee:[9,'tree','1f333'], oa:[9,'boat','26f5'], ai:[9,'rain','1f327'], oo:[9,'spoon','1f944'], ar:[9,'star','2b50'], or:[9,'corn','1f33d'],
};
// The 29 sounds every beginner needs. Sentences wait until all of them are known.
export const PHONICS = ['s','a','t','p','i','n','m','d','g','o','c','k','ck','e','u','r','h','b','f','l','j','v','w','x','y','z','qu','sh','ch','th','ng'];
// how a letter or letter team is written on a brick
export const face = (l) => l.replace('_', '-');
export const VOWELS = ['a','e','i','o','u'];
// letters that look or sound alike: never offered together while a sound is new
export const CONFUSE = { b:'dp', d:'bp', p:'bdq', m:'nw', n:'mu', u:'n', i:'e', e:'i', c:'k', k:'c', f:'v', v:'fw', s:'z', z:'s', g:'j', j:'g', w:'mv', t:'f', h:'n', a:'o', o:'a', l:'t' };

// word: [level, graphemes, picture, group]   group = pictures too alike to show together
export const WORDS = {
  ant:[1,'a n t','1f41c','crawl'], pin:[1,'p i n','1f4cc',''], tap:[1,'t a p','1f6b0',''], pan:[1,'p a n','1f373',''], nap:[1,'n a p','1f634','face'],
  sat:[1,'s a t'], sit:[1,'s i t','1f9d8','person'], tip:[1,'t i p'], pat:[1,'p a t'], sip:[1,'s i p'], tan:[1,'t a n'], at:[1,'a t'], an:[1,'a n'],

  cat:[2,'c a t','1f431','pet'], dog:[2,'d o g','1f436','pet'], map:[2,'m a p','1f5fa',''], pot:[2,'p o t','1f372','cook'], cap:[2,'c a p','1f9e2','wear'],
  can:[2,'c a n','1f96b','cook'], sad:[2,'s a d','1f622','face'], mad:[2,'m a d','1f620','face'], mom:[2,'m o m','1f469','person'], dad:[2,'d a d','1f468','person'],
  kid:[2,'k i d','1f9d2','person'], sock:[2,'s o ck','1f9e6',''], pig:[2,'p i g','1f437','pet'], pack:[2,'p a ck','1f392','bag'], sick:[2,'s i ck','1f912','face'], gas:[2,'g a s','26fd',''],
  top:[2,'t o p'], mop:[2,'m o p'], dot:[2,'d o t','1f535','shape'], man:[2,'m a n'], mat:[2,'m a t'], dig:[2,'d i g','26cf','tool'], kick:[2,'k i ck'], pop:[2,'p o p'], on:[2,'o n'], am:[2,'a m'], did:[2,'d i d'], got:[2,'g o t'], not:[2,'n o t'],

  sun:[3,'s u n','1f31e','hot'], bus:[3,'b u s','1f68c','ride'], bug:[3,'b u g','1f41b','crawl'], bed:[3,'b e d','1f6cf','sleep'], hen:[3,'h e n','1f414','bird'],
  hat:[3,'h a t','1f3a9','wear'], red:[3,'r e d','1f534',''], ten:[3,'t e n','1f51f','num'], pen:[3,'p e n','1f58a','write'], net:[3,'n e t','1f945',''],
  nut:[3,'n u t','1f95c',''], cup:[3,'c u p','1f964','drink'], hug:[3,'h u g','1f917','face'], bat:[3,'b a t','1f987',''], rat:[3,'r a t','1f400',''],
  run:[3,'r u n','1f3c3','person'], tub:[3,'t u b','1f6c1','wash'], duck:[3,'d u ck','1f986','bird'], hot:[3,'h o t','1f975','face'], egg:[3,'e gg','1f95a',''],
  rock:[3,'r o ck','1faa8',''], hut:[3,'h u t','1f6d6','home'], mug:[3,'m u g','2615','drink'], bag:[3,'b a g','1f45c','bag'],
  big:[3,'b i g'], cut:[3,'c u t','2702','tool'], hop:[3,'h o p'], bad:[3,'b a d','1f44e','sign'], get:[3,'g e t'], mud:[3,'m u d'], hit:[3,'h i t'], bun:[3,'b u n'], had:[3,'h a d'], him:[3,'h i m'], ran:[3,'r a n'], but:[3,'b u t'], us:[3,'u s'], hid:[3,'h i d'],

  fox:[4,'f o x','1f98a','pet'], box:[4,'b o x','1f4e6',''], van:[4,'v a n','1f690','ride'], jet:[4,'j e t','2708','ride'], web:[4,'w e b','1f578',''],
  log:[4,'l o g','1fab5',''], leg:[4,'l e g','1f9b5','body'], six:[4,'s i x','0036','num'], wet:[4,'w e t','1f4a6','wash'], win:[4,'w i n','1f3c6',''],
  fan:[4,'f a n','1faad',''], bell:[4,'b e ll','1f514',''], doll:[4,'d o ll','1fa86','person'], yum:[4,'y u m','1f60b','face'], lock:[4,'l o ck','1f512',''], kiss:[4,'k i ss','1f48b','mouth'],
  yes:[4,'y e s','2705','sign'], zip:[4,'z i p'], jam:[4,'j a m'], fun:[4,'f u n'], fix:[4,'f i x'], quick:[4,'qu i ck'], lid:[4,'l i d'], if:[4,'i f'], will:[4,'w i ll'], fit:[4,'f i t'],

  ship:[5,'sh i p','1f6a2','ride'], fish:[5,'f i sh','1f41f',''], shop:[5,'sh o p','1f3ea','home'], chick:[5,'ch i ck','1f424','bird'], ring:[5,'r i ng','1f48d',''],
  king:[5,'k i ng','1f934','person'], shell:[5,'sh e ll','1f41a',''], bath:[5,'b a th','1f6c0','wash'], dish:[5,'d i sh','1f37d','cook'], wing:[5,'w i ng','1fabd','bird'],
  cash:[5,'c a sh','1f4b5',''], song:[5,'s o ng','1f3b5',''],
  thin:[5,'th i n'], chop:[5,'ch o p'], wish:[5,'w i sh'], path:[5,'p a th'], long:[5,'l o ng'], sing:[5,'s i ng'], much:[5,'m u ch'],

  frog:[6,'f r o g','1f438',''], crab:[6,'c r a b','1f980','crawl'], drum:[6,'d r u m','1f941',''], flag:[6,'f l a g','1f6a9',''], hand:[6,'h a n d','270b','body'],
  nest:[6,'n e s t','1faba','bird'], tent:[6,'t e n t','26fa','camp'], milk:[6,'m i l k','1f95b','drink'], truck:[6,'t r u ck','1f69a','ride'], sled:[6,'s l e d','1f6f7','ride'],
  plug:[6,'p l u g','1f50c',''], stop:[6,'s t o p','1f6d1',''], swim:[6,'s w i m','1f3ca','person'], gift:[6,'g i f t','1f381',''], clock:[6,'c l o ck','23f0',''],
  plant:[6,'p l a n t','1fab4',''], brush:[6,'b r u sh','1f58c','write'], lips:[6,'l i p s','1f444','mouth'], camp:[6,'c a m p','1f3d5','camp'],
  jump:[6,'j u m p'], help:[6,'h e l p'], fast:[6,'f a s t'], snap:[6,'s n a p'], spin:[6,'s p i n'], grab:[6,'g r a b'], best:[6,'b e s t'], went:[6,'w e n t'], lost:[6,'l o s t'], wind:[6,'w i n d','1f32c','sky'],

  cake:[8,'c a_e k','1f370','cook'], bike:[8,'b i_e k','1f6b2','ride'], bone:[8,'b o_e n','1f9b4',''], cube:[8,'c u_e b','1f9ca',''], home:[8,'h o_e m','1f3e0','home'], kite:[8,'k i_e t','1fa81',''],
  lake:[8,'l a_e k','1f3de',''], snake:[8,'s n a_e k','1f40d','crawl'], wave:[8,'w a_e v','1f30a','wash'], game:[8,'g a_e m','1f3ae',''], smile:[8,'s m i_e l','1f604','face'], slide:[8,'s l i_e d','1f6dd',''],
  cone:[8,'c o_e n','1f366','cook'], rope:[8,'r o_e p','1faa2',''], hole:[8,'h o_e l','1f573',''], skate:[8,'s k a_e t','26f8','wear'], plane:[8,'p l a_e n','1f6e9','ride'],
  make:[8,'m a_e k'], take:[8,'t a_e k'], made:[8,'m a_e d'], ride:[8,'r i_e d'], time:[8,'t i_e m'], hide:[8,'h i_e d'], bake:[8,'b a_e k'], name:[8,'n a_e m'], same:[8,'s a_e m'], ate:[8,'a_e t'], late:[8,'l a_e t'], gave:[8,'g a_e v'], joke:[8,'j o_e k'], cute:[8,'c u_e t'],

  tree:[9,'t r ee','1f333',''], bee:[9,'b ee','1f41d','crawl'], sheep:[9,'sh ee p','1f411','pet'], feet:[9,'f ee t','1f9b6','body'], queen:[9,'qu ee n','1f478','person'], boat:[9,'b oa t','26f5','ride'], goat:[9,'g oa t','1f410','pet'],
  coat:[9,'c oa t','1f9e5','wear'], rain:[9,'r ai n','1f327','wash'], snail:[9,'s n ai l','1f40c','crawl'], train:[9,'t r ai n','1f682','ride'], moon:[9,'m oo n','1f319',''], spoon:[9,'s p oo n','1f944','cook'], boot:[9,'b oo t','1f462','wear'],
  star:[9,'s t ar','2b50',''], car:[9,'c ar','1f697','ride'], shark:[9,'sh ar k','1f988',''], corn:[9,'c or n','1f33d','cook'], fork:[9,'f or k','1f374','cook'],
  sleep:[9,'s l ee p'], green:[9,'g r ee n'], need:[9,'n ee d'], road:[9,'r oa d'], wait:[9,'w ai t'], soon:[9,'s oo n'], food:[9,'f oo d'], far:[9,'f ar'], farm:[9,'f ar m'],
};

// "speed words": read by sight, too common to sound out every time
export const SIGHT = { the:1, is:1, it:1, in:1, and:2, to:2, go:2, no:2, we:3, me:3, he:3, my:3, up:3, you:4, see:4, look:4, for:4, was:4,
  she:5, are:5, do:5, that:5, said:6, like:6, play:6, come:6, here:6, have:6,
  a:2, I:3, has:4, his:4, with:5, this:5, of:6, so:7, they:7, what:7, put:7, all:7, then:7, her:8, now:8, them:8, day:9, out:9, one:9, two:9, say:9, who:10, when:10 };
// words inside sentences and stories that are not practised by themselves:  how they sound, for the listener
export const EXTRA = { goes:'G OW Z', gets:'G EH T S', runs:'R AH N Z', takes:'T EY K S', sings:'S IH NG Z', wins:'W IH N Z', race:'R EY S' };

// Sentences: [level, sentence, picture, two other pictures].  A picture is "who does-something" or "who on/in/has/to/under what".
export const SENTENCES = [
  [7,'The cat sat.','cat sit','dog sit','cat run'], [7,'The dog can dig.','dog dig','dog nap','pig dig'], [7,'The pig is in the tub.','pig in tub','pig in box','hen in tub'], [7,'A bug is on the bed.','bug on bed','bug on drum','cat on bed'],
  [7,'The hen sat on the egg.','hen on egg','hen on box','rat on egg'], [7,'The fox is in the box.','fox in box','fox on log','dog in box'], [7,'The duck can swim.','duck swim','duck run','cat swim'], [7,'The frog is on the log.','frog on log','frog on rock','dog on log'],
  [7,'The kid has a hat.','kid has hat','kid has bell','king has hat'], [7,'The rat ran to the van.','rat to van','rat to bed','cat to van'], [7,'The man is sad.','man sad','man mad','kid sad'], [7,'Mom has a big mug.','mom has mug','mom has map','dad has mug'],
  [7,'Dad has a fish.','dad has fish','dad has sock','kid has fish'], [7,'The crab is on the rock.','crab on rock','crab on cup','frog on rock'], [7,'A bat is in the hut.','bat in hut','bat in box','rat in hut'], [7,'The kid can jump.','kid hop','kid nap','frog hop'],
  [7,'The egg is in the cup.','egg in cup','egg in hat','nut in cup'], [7,'I see a fish in the net.','fish in net','fish in tub','crab in net'], [7,'The chick is on the drum.','chick on drum','chick on bed','dog on drum'], [7,'Bix is in the van.','bix in van','lug in van','bix in tent'],
  [7,'Nim can sing.','nim sing','nim nap','bix sing'], [7,'Lug has a big rock.','lug has rock','lug has bell','nim has rock'], [7,'The king has a ring.','king has ring','king has fan','man has ring'], [7,'The frog sat on the king!','frog on king','frog on box','duck on king'],
  [7,'The cat and the dog run.','cat+dog run','cat+pig run','cat+dog nap'], [7,'The nut is in my bag.','nut in bag','nut in cup','egg in bag'], [7,'Look at the jet go up!','jet up','van up','jet down'], [7,'We can run to the tent.','kid to tent','kid to ship','dog to tent'],
  [7,'A pig can nap.','pig nap','pig run','hen nap'], [7,'The rat can run.','rat run','rat nap','pig run'], [7,'Nim has a bell.','nim has bell','nim has bag','lug has bell'], [7,'The fox has a sock.','fox has sock','fox has fish','pig has sock'],
  [7,'Bix can swim.','bix swim','bix nap','lug swim'], [7,'Dad is in bed.','dad in bed','dad in tub','kid in bed'],
  [8,'The snake has a cake.','snake has cake','snake has bone','duck has cake'], [8,'I can ride my bike.','kid on bike','kid on slide','king on bike'], [8,'The dog hid the bone.','dog has bone','dog has cake','cat has bone'], [8,'The kite is on the lake.','kite on lake','kite on home','duck on lake'],
  [8,'Bix has a skate.','bix has skate','bix has bone','nim has skate'], [8,'The rat is in the hole.','rat in hole','rat in hat','fox in hole'], [8,'Mom made a cake.','mom has cake','mom has pan','dad has cake'], [8,'Nim is on the slide.','nim on slide','nim on bike','lug on slide'],
  [8,'The king has a kite.','king has kite','king has bone','kid has kite'], [8,'The cat is at home.','cat in home','cat in ship','dog in home'], [8,'Lug ate the cone.','lug has cone','lug has cube','bix has cone'], [8,'A crab is in the wave.','crab in wave','crab in box','snake in wave'],
  [8,'Take the rope to the plane.','rope to plane','rope to bike','cake to plane'], [8,'The kid has a big smile.','kid glad','kid sad','king glad'], [8,'The frog hid in the cake!','frog in cake','frog in hole','rat in cake'], [8,'I like to hide in the tent.','kid in tent','kid in box','cat in tent'],
  [9,'The goat is on the boat.','goat on boat','goat on train','sheep on boat'], [9,'The bee is on the tree.','bee on tree','bee on car','snail on tree'], [9,'The sheep is in the rain.','sheep under rain','sheep under moon','goat under rain'], [9,'The snail is on the train.','snail on train','snail on boot','bee on train'],
  [9,'I see the moon and a star.','moon+star','moon+tree','rain+star'], [9,'The queen has a spoon.','queen has spoon','queen has corn','king has spoon'], [9,'The shark has a coat!','shark has coat','shark has boot','sheep has coat'], [9,'The goat ate the corn.','goat has corn','goat has fork','bee has corn'],
  [9,'Lug can sleep in the car.','lug in car','lug in boat','bix in car'], [9,'The frog is in the boot.','frog in boot','frog in car','bee in boot'], [9,'Put the star on the tree.','star on tree','moon on tree','star on boat'], [9,'The bee and the goat play.','bee+goat hop','bee+sheep hop','snail+goat hop'],
  [9,'The sheep has a fork.','sheep has fork','sheep has spoon','queen has fork'], [9,'Bix is on the moon!','bix on moon','nim on moon','bix on train'], [9,'We need a boat in the rain.','boat under rain','boat under moon','car under rain'], [9,'The train has a star.','train has star','train has moon','boat has star'],
  [10,'The big dog got in the van with Dad.','dog+dad in van','dog+dad in tub','cat+dad in van'], [10,'The duck went for a swim in the rain.','duck under rain','duck on bed','snail under rain'], [10,'The fox hid the egg in his hat.','egg in hat','egg in nest','fox in hat'], [10,'The king lost his ring in the lake.','ring in lake','ring in box','king in lake'],
  [10,'Mom made a cake, and the cat sat on it!','cat on cake','cat on bed','mom on cake'], [10,'Nim can not sleep, so she sings to the moon.','nim under moon','nim under rain','lug under moon'], [10,'Lug is so big that he can not fit in the car.','lug on car','lug in tub','bix on car'], [10,'When the sun is hot, the pig gets in the tub.','pig in tub','pig on bed','goat in tub'],
  [10,'The snail got to the top of the tree.','snail on tree','snail on train','bee on tree'], [10,'Bix and Nim ride in a boat on the lake.','bix+nim in boat','bix+nim in car','bix+lug in boat'], [10,'The sheep lost her coat, and now the goat has it.','goat has coat','sheep has coat','goat has hat'], [10,'The kid gave the queen a big star.','queen has star','kid has star','queen has moon'],
  [10,'A shark is in the tub, so I will not get in!','shark in tub','shark in boat','kid in tub'],
];
// Little stories: each line has its own picture. The question is spoken, and he picks the answer.
export const STORIES = [
  { id:'kite', pic:'1fa81', lines:[['Bix has a red kite.','bix has kite'],['The wind is fast.','wind'],['Up, up, up it goes!','kite up'],['Now it is in the tree.','kite on tree']], q:'Where is the kite?', a:['tree','boat','car'] },
  { id:'cake', pic:'1f370', lines:[['Nim made a cake.','nim has cake'],['Lug sat on it!','lug on cake'],['Nim is mad.','nim mad'],['So Lug will bake a big cake.','lug has cake']], q:'What did Lug sit on?', a:['cake','drum','egg'] },
  { id:'duck', pic:'1f986', lines:[['A duck is lost in the rain.','duck under rain'],['It is wet and sad.','duck sad'],['The frog can help.','frog+duck hop'],['Now the duck is at home.','duck in home']], q:'Who can help the duck?', a:['frog','king','crab'] },
  { id:'band', pic:'1f941', lines:[['Nim has a drum.','nim has drum'],['Bix has a bell.','bix has bell'],['They play a song.','nim+bix sing'],['The goat will sing!','goat sing']], q:'Who will sing?', a:['goat','shark','cat'] },
  { id:'crab', pic:'1f980', lines:[['It is hot, so the king gets in the lake.','king in lake'],['A crab is on his hat!','crab on king'],['The king runs home.','king to home']], q:'What is on his hat?', a:['crab','ring','bee'] },
  { id:'race', pic:'1f40c', lines:[['The fox and the snail run a race.','fox+snail run'],['The fox is fast, but he takes a nap.','fox nap'],['The snail will not stop.','snail run'],['The snail wins!','snail has star']], q:'Who wins the race?', a:['snail','fox','frog'] },
  { id:'moon', pic:'1f319', lines:[['The moon is up.','moon up'],['Lug can not sleep.','lug sad'],['Nim sings him a song.','nim sing'],['Now Lug is in bed.','lug in bed']], q:'Where is Lug?', a:['bed','car','tree'] },
  { id:'boot', pic:'1f462', lines:[['Bix lost his boot.','bix sad'],['It is not in the van.','van'],['It is not on the bed.','bed'],['Look! The dog has it!','dog has boot']], q:'Who has the boot?', a:['dog','cat','king'] },
];
// a sentence's own name: just its letters.  "The cat sat." -> thecatsat
export const sid = (t) => t.toLowerCase().replace(/[^a-z]/g, '');
// the words of a sentence, as they are practised ("The" -> the, but I stays I)
export const toks = (t) => t.replace(/[^A-Za-z ]/g, '').split(' ').map((w) => (w === 'I' ? w : w.toLowerCase()));

export const NUM = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];

// Each level ends with a test. The icon is what shows on the map.
export const READ_LEVELS = [
  { name:'First sounds', about:'s a t p i n, and tiny words like tap and pin', ic:'s' },
  { name:'More sounds', about:'m d g o c k, and words like cat, dog, sock', ic:'d' },
  { name:'Three-letter words', about:'e u r h b, and words like sun, bed, duck', ic:'sun' },
  { name:'All the letters', about:'f l j v w x y z qu, and words like fox, jet, bell', ic:'fox' },
  { name:'Letter teams', about:'sh ch th ng, and words like ship, fish, ring', ic:'sh' },
  { name:'Longer words', about:'frog, truck, plant, and enough words to start sentences', ic:'frog' },
  { name:'First sentences', about:'The cat sat. The dog can dig.', ic:'1f4d6' },
  { name:'Magic e', about:'cake, bike, bone, and sentences with them', ic:'cake' },
  { name:'Vowel teams', about:'tree, boat, rain, spoon, star, and sentences with them', ic:'tree' },
  { name:'Longer sentences', about:'The fox hid the egg in his hat.', ic:'1f4dd' },
  { name:'Little stories', about:'three or four sentences and a question', ic:'1f4da' },
];
export const MATH_LEVELS = [
  { name:'Numbers to 5', about:'count and find 1 to 5', ic:'5' },
  { name:'Numbers to 10', about:'count to 10, more and less', ic:'10' },
  { name:'What comes next', about:'number order, one more, one less', ic:'7 8 ?' },
  { name:'Adding to 5', about:'2 + 3, parts of 5', ic:'2+3' },
  { name:'Taking away to 5', about:'5 − 2', ic:'5−2' },
  { name:'Adding to 10', about:'6 + 4, making 10', ic:'6+4' },
  { name:'Taking away to 10', about:'9 − 4', ic:'9−4' },
  { name:'Teen numbers', about:'10 and some more, up to 20', ic:'14' },
  { name:'Adding to 20', about:'8 + 5, doubles', ic:'8+5' },
  { name:'Taking away to 20', about:'13 − 5', ic:'13−5' },
  { name:'Tens and ones', about:'numbers to 100, like 34 = 30 and 4', ic:'34' },
  { name:'Bigger sums', about:'40 + 30, 45 + 10, 67 − 20', ic:'45+10' },
  { name:'Counting in jumps', about:'by 2s, 5s and 10s', ic:'5 10 ?' },
  { name:'Times 2, 5 and 10', about:'equal groups, like 3 × 5', ic:'3×5' },
  { name:'Times 3 and 4', about:'4 × 3, 6 × 4', ic:'4×3' },
  { name:'Sharing', about:'dividing by 2, 5 and 10, like 10 ÷ 2', ic:'10÷2' },
  { name:'Dividing by 3 and 4', about:'12 ÷ 3, 20 ÷ 4', ic:'12÷3' },
  { name:'Number champion', about:'all four together, with bigger numbers', ic:'1f451' },
];
// What each trophy opens. A trophy is one passed test, in reading or maths.
export const PRIZES = [
  { at:1, game:'fly' }, { at:2, car:'shark' }, { at:3, game:'smash' }, { at:4, car:'digger' }, { at:5, game:'train' }, { at:7, car:'dragon' }, { at:9, car:'icecream' }, { at:11, car:'rover' }, { at:14, car:'sub' }, { at:17, car:'saucer' }, { at:21, car:'steam' }, { at:25, car:'crown' },
];
// Rewards a grown-up can promise. The child hears the picture's name.
export const REWARDS = [
  { id:'ice', pic:'1f366', name:'An ice cream' }, { id:'park', pic:'1f6dd', name:'A trip to the park' }, { id:'film', pic:'1f3ac', name:'A movie night' }, { id:'toy', pic:'1f9f8', name:'A new toy' }, { id:'pizza', pic:'1f355', name:'A pizza' },
  { id:'book', pic:'1f4da', name:'A new book' }, { id:'swim', pic:'1f3ca', name:'A swim' }, { id:'play', pic:'1f3ae', name:'Extra playtime' }, { id:'other', pic:'1f381', name:'A surprise' },
];

// Voice lines. h = main voice, a = race announcer
export const LINES = {
  // home
  hello:'Hi, builder! What do you want to play?', race:'Race!', blast:'Blast!', build:'Build!', garage:'My garage!', models:'My models!',
  title:'Brick! Zoom! Boom!',
  // reading prompts
  find_sound:'Find the sound...', sound_starts:'What sound starts...', read_pic:'Read the word. Which picture is it?', find_word:'Find the word...',
  put_together:'Put the sounds together. What word is it?', speed_word:'Speed word! Find...', build_word:'Build the word...',
  new_sound:'New sound! This one says...', as_in:'as in...', blast_all:'Blast every one that says...', next_letter:'What comes next?', it_says:'It says...', first:'First...',
  // maths prompts
  find_num:'Find the number...', how_many:'Count them! How many?', find_group:'Which one has...', more:'Which one has more?', less:'Which one has less?',
  comes_next:'What number comes next?', missing:'Which number is missing?', plus:'plus', take_away:'take away', makes_q:'makes how many?', makes:'makes', leaves_q:'How many are left?', leaves:'leaves',
  one_more:'What is one more than...', one_less:'What is one less than...', and_w:'and', new_num:'New number! This is...', count_with:"Let's count!",
  gap:'Which brick fits the gap?', we_need:'We need...', we_have:'We have...', tower:'Build a tower! Stop at...', too_many:'Oops, one too many! Take one off.', not_yet:'Not yet. Keep building!',
  times:'times', groups_of:'groups of', shared:'shared between', each_q:'How many each?', divided:'divided by', by_2:'Count by twos!', by_3:'Count by threes!', by_4:'Count by fours!', by_5:'Count by fives!', by_10:'Count by tens!',
  in_all:'How many in all?', groups_say:'Count the groups!', share_say:"Let's share them out!",
  load:'Load the blaster with...', push_fire:'Now push the big red button!', rocks:'rocks!', blast_n:'Blast...', altogether:'How many altogether?', order:'Put the numbers in order!',
  // coaching
  oops:'Oops! That one says...', oops2:'Good try! That one is...', try_again:"Let's try again!", listen:'Listen one more time.', almost:'Almost!', this_one:"Here it is! It's this one.", sound_out:"Let's sound it out.",
  need_first:'We need...', kept:'You kept trying, and you got it!', tap_gate:'Tap the gate you want!', tap_target:'Tap the one you want to blast!', drag:'Tap the brick that goes next!',
  // praise
  p1:'Awesome!', p2:'You got it!', p3:"Boom! That's it!", p4:'Super driving!', p5:'Great listening!', p6:'Wow, nice one!', p7:'High five!', p8:'Great thinking!', p9:'You did it!', p10:'Zoom zoom!', p11:'Brick-tastic!', p12:'Way to go!',
  // build models
  b_rocket:"Let's build a rocket!", b_racecar:"Let's build a race car!", b_robot:"Let's build a robot!", b_castle:"Let's build a castle!", b_dino:"Let's build a dinosaur!", b_truck:"Let's build a fire truck!", b_plane:"Let's build a plane!", b_ship:"Let's build a pirate ship!",
  built:'Look what you built!', blastoff:'Blast off!', next_part:'Here comes the next part!',
  // rewards + flow
  gold:'You won a gold brick!', new_car:'Wow! You unlocked a new car!', stars3:'Three stars!', bonus:'Bonus time! Blast everything!', boss:'Look out! A giant space rock! Help me blast it!', pick_car:'Pick your car!', locked:'Win more gold bricks to get this one!',
  grown:'This part is for grown-ups. Ask a grown-up to help you!', break_:'Great playing! Time to give your eyes a rest. See you soon!', swipe:'Slide your finger to steer!',
  paint:'New colour!', more_coins:'Collect more coins to get new paint!', new_paint:'You got new paint! Look in your garage!',
  again:'Play again?', all_done:'All done! Great job!',
  // saying it out loud
  your_turn:'Your turn! Say...', what_sound:'What sound does it make? Say it out loud!', say_num:'Now say the number out loud!', say_word:'What word is it? Say it out loud!', say_it2:'Now you say it!',
  smash:'Say it to smash the gate!', zap:'Say it to blast it!', snap:'Say it to snap it in!',
  heard1:'I heard you!', heard2:'Loud and clear!', heard3:'What a super voice!', heard4:'Perfect sound!', heard5:'You said it!',
  louder:"I can't hear you. Say it nice and loud!", its_name:"That's the letter's name. Its sound is...", i_heard:'I heard...', this_says:'This one says...', this_is:'This one is...', so_close:'So close! Listen...', good_say:'Good try! Listen...',
  good_try:"Great trying! We'll practice that one again.", with_me:'Say it with me!', together:'All together!',
  all_letters:'You found all the letters! They make a secret word!', blend1:'Watch the letters. Say the sounds with me!', blend2:'Now fast!', made:'You made the word...', which_pic:'Which picture is it?', secret:'Find the letters to make a secret word!', next_letter2:'Next letter!',
  level_up:"Level up! You're getting stronger!", crew_here:'Look! The Boom Crew is here!',
  // new games
  fly:'Fly!', smash_g:'Smash!', train:'All aboard!', story:'Story time!', map:'Your map!', fly_go:"Your car can fly! Let's go!", tap_ring:'Fly through the ring you want!', smash_go:'Castle crash! Smash the right tower!', tap_tower:'Tap the tower you want to smash!',
  train_go:'All aboard the brick train!', load_two:'Load the wagons! We need...', put:'Put...', in_each:'in every wagon!', share_all:'Share the bricks! Give every wagon the same.', same_each:'Every wagon needs the same!', tap_wagon:'Tap a wagon to load a brick!', each_wagon:'How many in each wagon?', order_words:'Put the words in order!', train_off:'Choo choo! Off we go!', tap_card:'Tap the one you want!',
  // sentences and stories
  all_words:'You found all the words! They make a sentence!', secret_line:'Find the words to make a sentence!', read_line:'Now read it out loud!', read_self:'Read it by yourself!', read_done:'Tap the button when you have read it!', tap_word:'Tap a word if you need help.', this_word:'This word is...', it_all:'Listen to it all together.', you_read:'You read...',
  read1:'Great reading!', read2:'You read the whole sentence!', read3:'Wow! What a reader!', story_go:"Let's read a story!", the_end:'The end! You read a whole story!', magic_e:'Magic e! It is quiet, and the other letter says its name.', team:'These letters are a team. They say...',
  w10:'You can read ten words!', w25:'You can read twenty-five words!', w50:'You can read fifty words! Time for sentences!', w75:'You can read seventy-five words!', w100:'You can read one hundred words!', w150:'You can read one hundred and fifty words!',
  // tests, trophies, map
  test_ready:"You're ready for the champion test! Tap the trophy!", test_go:'Champion test! Eight questions. Take your time, and do your best!', test_go5:'Champion test! Five questions. Take your time, and do your best!', test_pass:'You passed the test!', trophy:'You won a trophy!', new_level:'New level!', test_close:"So close! Let's practise a little more, and try again.", test_right:'The answer is...', new_game:'Wow! You unlocked a new game!', next_test:'Play some more to get ready for the test!', locked_cup: 'Win trophies to get this car!', locked_game:'Win trophies to open this game!', locked_story:'Learn all the sounds and read more words to open the stories!', champ:'You are a champion!',
  // goals set by a grown-up
  goal_new:'Your grown-up set you a goal!', goal_is:'Your goal is...', prize_is:'Your prize is...', goal_done:'You did it! You reached your goal! Go and show your grown-up!', goal_go:'Keep going! You are getting closer!',
  g_math:'pass your number test!', g_read:'pass your reading test!', g_words:'read more words!', g_days:'play on different days!', g_games:'finish more games!',
  r_ice:'an ice cream!', r_park:'a trip to the park!', r_film:'a movie night!', r_toy:'a new toy!', r_pizza:'a pizza!', r_book:'a new book!', r_swim:'a swim!', r_play:'extra playtime!', r_other:'a surprise!',
  // level names, spoken on the map
  lr1:'First sounds!', lr2:'More sounds!', lr3:'Three-letter words!', lr4:'All the letters!', lr5:'Letter teams!', lr6:'Longer words!', lr7:'First sentences!', lr8:'Magic e words!', lr9:'Vowel teams!', lr10:'Longer sentences!', lr11:'Little stories!',
  lm1:'Numbers to five!', lm2:'Numbers to ten!', lm3:'What comes next!', lm4:'Adding to five!', lm5:'Taking away to five!', lm6:'Adding to ten!', lm7:'Taking away to ten!', lm8:'Teen numbers!', lm9:'Adding to twenty!', lm10:'Taking away to twenty!', lm11:'Tens and ones!', lm12:'Bigger sums!', lm13:'Counting in jumps!', lm14:'Times two, five and ten!', lm15:'Times three and four!', lm16:'Sharing!', lm17:'Dividing by three and four!', lm18:'Number champion!',
  sq_kite:'Where is the kite?', sq_cake:'What did Lug sit on?', sq_duck:'Who can help the duck?', sq_band:'Who will sing?', sq_crab:'What is on his hat?', sq_race:'Who wins the race?', sq_moon:'Where is Lug?', sq_boot:'Who has the boot?',
  mic_ask:'Ask a grown-up to turn on the microphone. Then I can hear you!', mic_test:'Say hello! Can I hear you?', mic_ok:'Hooray! I can hear you!',
};
// How to make each sound, for when it does not come out right the first time
export const TIPS = {
  s:'Teeth together, and hiss like a snake.', a:"Open wide, like you're biting a big apple.", t:'Tap your tongue behind your teeth.', p:'Pop your lips, with a tiny puff of air.', i:'Make a little smile, and say it short.', n:'Put your tongue up, and hum through your nose.',
  m:'Close your lips, and hum.', d:'Tap your tongue, and turn your voice on.', g:'Make it at the back of your mouth, with your voice on.', o:'Open your mouth nice and big.', k:'Make it at the back of your mouth, with a puff of air.', e:'Open your mouth a little bit, and say it short.',
  u:'Relax your mouth, and say it short.', r:'Pull your tongue back, and growl like a puppy.', h:"Breathe out, like you're fogging up a window.", b:'Pop your lips, and turn your voice on.', f:'Teeth on your bottom lip, and blow.', l:'Lift your tongue up behind your teeth.',
  j:'Push your lips out, and turn your voice on.', v:'Teeth on your bottom lip, and buzz.', w:'Make your lips small and round.', x:'Two sounds, super quick!', y:'Smile, and say it quickly.', z:'Teeth together, and buzz like a bee.', q:'Make your lips small and round, super quick!',
  sh:'Lips out, like a baby is sleeping.', ch:'Like a choo choo train!', th:'Peek your tongue out a tiny bit, and blow.', ng:'Hum at the back of your mouth.',
};
// The Boom Crew's own lines.  b = Bix, n = Nim, l = Lug
export const CREW_LINES = {
  b:{ hi:"I'm Bix! Super speed!", go:"Let's roll!", y1:'Zoom! You did it!', y2:'Whoa! That was fast!', y3:'High five, champion!', y4:'Awesome! You are so fast!', win:'We did it! Super speed!' },
  n:{ hi:"I'm Nim! Super sound!", go:'Say it nice and loud!', y1:'Hooray! I heard you!', y2:'Your voice is super!', y3:'What a great sound!', y4:'Wow! Super talking!', win:'We did it! Super sound!' },
  l:{ hi:"I'm Lug! Super strong!", go:'Time to build!', y1:'Boom! Strong answer!', y2:'Ha ha! Yes!', y3:'Brick power!', y4:"You're super strong!", win:'We did it! Super strong!' },
};
export const ANNOUNCER = { three:'Three!', two:'Two!', one:'One!', go:'Go!', boost:'Turbo boost!', pass:'You passed a car!', finish:'Here comes the finish line!', first_place:'First place! You won the race!', kaboom:'Kaboom!', ready:'Blaster ready!', final:'Last one! You can do it!' };
export const PRAISE = ['p1','p2','p3','p5','p6','p7','p8','p9','p10','p11','p12'];
