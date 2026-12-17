// Пиксельные картинки 12×12: каждая буква — цвет из палитры, точка — прозрачно.
(function () {
  'use strict';
  const P = {
    k: '#1c1630', w: '#ffffff', s: '#ffc9a0', r: '#ef4e5b', R: '#a82d45', o: '#ff9430', y: '#ffd93d', Y: '#c99716',
    g: '#4fd36b', G: '#1f8f52', b: '#4aa8ff', B: '#2660c4', p: '#b06bff', P: '#6b35b8', n: '#a8673a', N: '#6e3f26',
    e: '#c3cede', E: '#7b879e', m: '#ff8fb1',
  };
  const S = {
    hero: '...yyyyyy...|..yyyyyyyy..|.YYYYYYYYYY.|...ssssss...|...sksssks..|...ssssss...|..bbbbbbbb..|.sbbbbbbbbs.|.sbBBBBBBbs.|...BBBBBB...|...BB..BB...|..NNN..NNN..',
    rat: '............|............|..m......m..|..EE....EE..|..EEEEEEEE..|.EEkEEEEkEE.|.EEEEEEEEEE.|..EEEmmEEE..|...EEEEEE...|..EEEEEEEEm.|..m..mm..mm.|............',
    bat: '............|............|P..........P|PP..p..p..PP|PPP.pppp.PPP|PPPpkppkpPPP|PPPppppppPPP|PP.pwppwp.PP|P...pppp...P|.....pp.....|............|............',
    spider: '............|.....kk.....|k..k.kk.k..k|.k..kkkk..k.|..kkkkkkkk..|kkkkrkkrkkkk|..kkkkkkkk..|.k.kkRRkk.k.|k..kkkkkk..k|..k..kk..k..|.k........k.|............',
    skeleton: '...wwwwww...|..wwwwwwww..|..wkkwwkkw..|..wkkwwkkw..|..wwwkkwww..|...wkwkww...|.....ww.....|..wwwwwwww..|..w.wwww.w..|..w..ww..w..|....w..w....|...ww..ww...',
    ghost: '....bbbb....|..bbwwwwbb..|.bwwwwwwwwb.|.bwkkwwkkwb.|.bwkkwwkkwb.|.bwwwwwwwwb.|.bwwwkkwwwb.|.bwwwkkwwwb.|.bwwwwwwwwb.|.bwwwwwwwwb.|.bwbwwwwbwb.|.b..bb.b..b.',
    ogre: '..y......y..|..yGGGGGGy..|..GgggggggG.|.GggggggggG.|.GgrkggkrgG.|.GggggggggG.|.GgkwkkwkgG.|..GgggggggG.|.NNNNNNNNNN.|gNNNNyyNNNNg|g.NNNNNNNN.g|..GG....GG..',
    dragon: '.y........y.|.yy......yy.|R.rrrrrrrr.R|RRrrrrrrrrRR|RRrykrrkyrRR|R.rrrrrrrr.R|..rrkrrkrr..|..rwwwwwwr..|...rooooor..|..rroooorrr.|.rr.oooo..rr|....r..r....',
    ladder: '..nn....nn..|..nnnnnnnn..|..nn....nn..|..nn....nn..|..nnnnnnnn..|..nn....nn..|..nn....nn..|..nnnnnnnn..|..nn....nn..|..nn....nn..|..nnnnnnnn..|..nn....nn..',
    wood: '............|............|...NNNNNNNN.|..NnnnnnnnnN|.NssNnnnnnnN|.NsNsNnnnnnN|.NssNnnnnnnN|..NnnnnnnnN.|...NNNNNNN..|............|............|............',
    stone: '............|............|.....EEE....|...EEeeeEE..|..EeeweeeeE.|.EeewweeeeeE|.EeeeeeeeeeE|.EeeeeeeeEEE|..EEEeeEEEE.|....EEEEEE..|............|............',
    iron: '............|............|............|....eeeeee..|...ewwwwweE.|..eeeeeeeEE.|.EEEEEEEEEE.|.EeeeeeeeE..|.EEEEEEEEE..|............|............|............',
    gold: '............|....YYYY....|..YYyyyyYY..|.YyywwyyyyY.|.YywyYYyyyY.|YyyyyYyyyyyY|YyyyyYyyyyyY|.YyyyYyyyyY.|.YyyYYYyyyY.|..YYyyyyYY..|....YYYY....|............',
    food: '............|...w..w.....|....w..w....|...w..w.....|............|.ooooooooooo|.kkkkkkkkkk.|.BbbbbbbbbB.|..BbbbbbbB..|...BBBBBB...|............|............',
    heart: '............|..rrr..rrr..|.rwwrrrrrrr.|.rwrrrrrrrr.|.rrrrrrrrrr.|.rrrrrrrrrr.|..rrrrrrrr..|...rrrrrr...|....rrrr....|.....rr.....|............|............',
    sword: '..........ww|.........wwe|........wwe.|.......wwe..|......wwe...|.Y...wwe....|.YY.wwe.....|..YYwe......|...YYY......|..nNYYY.....|.nN...Y.....|nN..........',
    shield: '............|.BBBBBBBBBB.|.BbbbyybbbB.|.BbbbyybbbB.|.ByyyyyyyyB.|.BbbbyybbbB.|.BbbbyybbbB.|..BbbyybbB..|...BbyybB...|....BbbB....|.....BB.....|............',
    tree: '....GGGG....|..GGggggGG..|.GgggggggGG.|GgggrggggggG|GggggggggrgG|GGgggrgggggG|.GGGggggGGG.|...GGnnGG...|.....nn.....|.....nn.....|....nNNn....|...nnnnnn...',
    rock: '............|............|............|......EE....|.....EeeE...|..EEEeweeE..|.EeeEeeeeeE.|.EeweEeeeeEE|EeeeeeEeeeeE|EeeeeeeEEeeE|EEEEEEEEEEEE|............',
    house: '.....RR.....|....RrrR....|...RrrrrR...|..RrrrrrrR..|.RrrrrrrrrR.|RRRRRRRRRRRR|.ssssssssss.|.sbbsssssss.|.sbbssnnsss.|.ssssNnNsss.|.ssssNnysss.|.ssssNnNsss.',
    sprout: '............|............|............|..ggg..ggg..|.ggggg.gggg.|..GGggggGG..|....GggG....|.....gg.....|.....gg.....|...NNggNN...|..NNNNNNNN..|............',
    berry: '......GG....|.....GggG...|....n.......|...n.n......|..BBB.BBB...|.BbwbBbwbB..|.BbbbBbbbB..|.BBbBBBbBB..|..BBBBBBB...|...BbwbB....|...BbbbB....|....BBB.....',
    carrot: '....g..g....|....gg.gg...|.....gGg....|......G.....|...oooooo...|...oyooooo..|....ooooo...|....oyooo...|.....ooo....|.....ooo....|......o.....|............',
    pumpkin: '............|......GG....|.....GG.....|...oooooo...|.ooyooooooo.|.oyoRooRooo.|ooooRooRoooo|ooooRooRoooo|.oooRooRooo.|.oooooooooo.|...oooooo...|............',
    fish: '............|............|.....BBB....|B..BbbbbbB..|BBBbbbbbbbB.|BbbbbbbbkbbB|BBBbbwwbbbB.|B..BwwwwwB..|.....BBB....|............|............|............',
    crown: '............|............|.y...yy...y.|.yy..yy..yy.|.yyy.yy.yyy.|.yyyyyyyyyy.|.yyryyyyryy.|.yyyyyyyyyy.|.YYYYYYYYYY.|.yyyyyyyyyy.|............|............',
    wolf: '............|.E.......E..|.EE.....EE..|.EEEEEEEEE..|.EEyEEEyEE..|.EEEEEEEEE..|..EwwwwwE...|...wkkkw....|..EEwwwEE...|.EEEEEEEEEE.|.EE.EE.EE.EE|.ee.ee.ee.ee',
    slime: '............|............|....bbbb....|..bbwwbbbb..|.bbwbbbbbbb.|.bbbbbbbbbb.|bbkkbbbbkkbb|bbkkbbbbkkbb|bbbbbkkbbbbb|bbbbbbbbbbbb|.BBBBBBBBBB.|............',
    imp: '.k........k.|.kk......kk.|..rrrrrrrr..|.rrrrrrrrrr.|.rryrrrryrr.|.rrrrrrrrrr.|..rrwkwwrr..|...rrrrrr...|.R.rrrrrr.R.|.RRrrrrrrRR.|....rr.rr...|...kk...kk..',
    golem: '....NNNN....|...NnnnnN...|...nynnyn...|.NNNnnnnNNN.|NnnNooooNnnN|NnnNnoonNnnN|NnNnnnnnnNnN|NN.NnooNn.NN|oo.nnnnnn.oo|...nn..nn...|..NNn..nNN..|..NNN..NNN..',
    scroll: '............|..NNNNNNNN..|.NyyyyyyyyN.|..ssssssss..|..sNNNNNss..|..ssssssss..|..sNNNNsss..|..ssssssss..|..sNNNNNss..|.NyyyyyyyyN.|..NNNNNNNN..|............',
  };
  const cache = {};
  window.sprite = function (name) {
    if (!cache[name]) {
      const c = document.createElement('canvas');
      c.width = c.height = 12;
      const g = c.getContext('2d');
      S[name].split('|').forEach((row, y) => [...row].slice(0, 12).forEach((ch, x) => {
        if (P[ch]) { g.fillStyle = P[ch]; g.fillRect(x, y, 1, 1); }
      }));
      cache[name] = `<img class="px" alt="" draggable="false" src="${c.toDataURL()}">`;
    }
    return cache[name];
  };
  window.spriteRows = S;
})();
