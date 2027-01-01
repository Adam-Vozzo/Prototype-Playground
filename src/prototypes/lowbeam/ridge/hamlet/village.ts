import {Batch} from './model.ts'
import {house} from './houses.ts'
import {inn} from './inn.ts'
import {vending,yardLamp} from './fixtures.ts'
import {apron,boundary} from './yard.ts'
import {clippedPine,hedge,pots,treeWell} from './garden.ts'
import {lines} from './lines.ts'
import {mill} from './mill.ts'

export function* village():Generator<[string,Batch]> {
  let b=new Batch()
  lines(b,[607,636,666,694])
  boundary(b,601,614,7.95,.661)
  clippedPine(b.at(607,-12.31),6.88,9)
  house(b,617,15.6,10.9,7.84,'timber',.052,{pole:607})
  apron(b,615,624.4)
  hedge(b.at(628,-8.366),6.3,1.127,628)
  clippedPine(b.at(628,-13.614),4.63,12,true)
  house(b,643,13.51,12.14,8.143,'plaster',-.088,{pole:636})
  apron(b,634.6,655.9,17.9)
  yardLamp(b,654,0xffbd72)
  house(b,663,15.74,8.071,8.66,'kura')
  apron(b,658.941,664.984)
  boundary(b,665.1,679,7.13,.973,true)
  clippedPine(b.at(673,-14.8),6.922,3)
  house(b,686,13.29,10.874,7.305,'bungalow',.089,{gable:true,roofColor:0x865449})
  apron(b,679.3,692.9)
  yield ['Mill Village · lower lane',b]

  b=new Batch()
  lines(b,[694,721,740,769])
  mill(b)
  yield ['Mill Village · Sugisawa timber',b]

  b=new Batch()
  lines(b,[769,796,822,848])
  apron(b,770.3,784.9,18.21)
  house(b,778,13.37,10.913,6.731,'joiner',-.082,{pole:769})
  boundary(b,788,802,7.92,.537)
  clippedPine(b.at(789,-11.91),6.147,5,true)
  hedge(b.at(796,-9.1),6.41,.977,46)
  house(b,805,16.26,13.679,8.42,'timber',.071)
  apron(b,803,814.5,19.6)
  house(b,823,13.683,9.81,7.32,'plaster',-.036,{gable:true,pole:822,roofColor:0x55617b})
  apron(b,817.4,831.6)
  clippedPine(b.at(836,-10.36),4.886,11)
  house(b,839,17.061,6.111,6.765,'kura',.081)
  boundary(b,833.2,846.8,7.713,1.201,true)
  yield ['Mill Village · upper workshops',b]

  b=new Batch()
  lines(b,[848,866,889,916])
  house(b,853,15.71,10.366,7.98,'bungalow',.136)
  apron(b,847.8,859.4)
  hedge(b.at(862,-8.989),5.832,1.118,33)
  clippedPine(b.at(863,-14.917),6.831,82)
  inn(b)
  pots(b.at(869.828,-9.461,-.054),3)
  pots(b.at(885.179,-8.048,-.043),4)
  treeWell(b.at(888.53,-9.817),4.741,14,true)
  boundary(b,897.6,914.9,8.19,.893)
  house(b,906,16.77,9.213,7.119,'timber',-.039)
  yield ['Mill Village · Namioto inn',b]

  b=new Batch()
  lines(b,[916,944,970,998])
  house(b,925,14.43,12.48,7.981,'plaster',-.062,{pole:916})
  apron(b,918.146,932.8)
  clippedPine(b.at(935,-10.36),4.48,2)
  house(b,943,16.92,9.94,7.63,'joiner',0,{roofColor:0x80584b})
  apron(b,938.5,967.159,18.47,0x827964)
  vending(b,952)
  house(b,960,13.811,10.468,8.198,'bungalow',-.124)
  boundary(b,968.1,981.6,7.431,.769,true)
  house(b,983,15.287,11.744,8.372,'timber',.067,{gable:true})
  clippedPine(b.at(973,-11.489),6.39,36)
  apron(b,982.1,991.22)
  yield ['Mill Village · spring',b]

  b=new Batch()
  lines(b,[998,1024,1053,1080])
  boundary(b,993.118,1003.9,8.266,.542)
  clippedPine(b.at(998,-12.7),7.322,31)
  house(b,1011,14.054,9.692,7.272,'plaster',.124)
  apron(b,1004.5,1017.169)
  hedge(b.at(1024,-9.073),7.652,1.706,4)
  house(b,1033,16.344,8.91,7.945,'kura',.067)
  apron(b,1029.21,1040.214)
  house(b,1054,14.325,11.022,7.572,'bungalow',-.169,{pole:1053,roofColor:0x576675})
  apron(b,1048,1063.37)
  boundary(b,1065,1078.932,7.98,.765)
  clippedPine(b.at(1072,-12.5),5.882,43,true)
  yield ['Mill Village · hill gardens',b]

  b=new Batch()
  lines(b,[1080,1102,1133,1164],true)
  house(b,1091,14.53,12.388,7.422,'joiner',-.039,{gable:true})
  apron(b,1082,1099)
  house(b,1112,13.732,12.144,8.13,'shop',0,{pole:1102})
  apron(b,1101.27,1128.36,18.8)
  yardLamp(b,1112,0xffd390)
  hedge(b.at(1130.96,-8.601),4.4,.946,53)
  clippedPine(b.at(1129,-13.31),6.8,123)
  house(b,1141,16.279,12.127,8.511,'timber',.078)
  apron(b,1134,1149.05)
  house(b,1158,14.064,7.22,6.016,'bungalow',-.068,{pole:1164})
  boundary(b,1151,1168,7.736,.891,true)
  clippedPine(b.at(1165,-14.723),5.7,71)
  yield ['Mill Village · Yamaguchi store',b]
}
