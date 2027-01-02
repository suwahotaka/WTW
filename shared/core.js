// タイピング地政学 共通JS（PC版・スマホ版共通）。単体HTMLから外出し（2026-12-29）。
// コアロジック（DOM非依存）: 主食・主要産業・ローマ字判定・候補生成・勝敗等。
// ===== WTW CPU対戦試作 コアロジック（DOM非依存・テスト対象） =====
const STAPLES = {
  rice:    { name: '米',         keys: ['kome'] },
  wheat:   { name: '小麦',       keys: ['komugi'] },
  corn:    { name: 'とうもろこし', keys: ['toumorokoshi'] },
  potato:  { name: 'ジャガイモ', keys: ['jagaimo'] },
  taro:    { name: 'タロイモ',   keys: ['taroimo'] },
  cassava: { name: 'キャッサバ', keys: ['kyassaba'] },
  yam:     { name: 'ヤムイモ',   keys: ['yamuimo'] },
  millet:  { name: 'キビ',       keys: ['kibi'] },
  sorghum: { name: 'ソルガム',   keys: ['sorugamu'] },
  teff:    { name: 'テフ',       keys: ['tefu'] },
  barley:  { name: '大麦',       keys: ['oomugi'] },
};
// 主食割り当て（暫定のたたき台。181カ国・地域。シベリア・樺太・カムチャッカはジャガイモで暫定）
const STAPLE_OF = {
  USA:'corn', Canada:'wheat', Greenland:'potato', Mexico:'corn', Cuba:'rice',
  Colombia:'rice', Panama:'rice', Venezuela:'corn', Guyana:'rice', Suriname:'rice', Ecuador:'rice',
  Peru:'potato', Brazil:'rice', Bolivia:'potato', Paraguay:'cassava', Chile:'wheat',
  Argentina:'wheat', Uruguay:'wheat',
  Iceland:'potato', UK:'potato', Ireland:'potato', Norway:'potato', Sweden:'potato',
  Finland:'wheat', Denmark:'wheat', Portugal:'wheat', Spain:'wheat', Andorra:'wheat',
  France:'wheat', Monaco:'wheat', Belgium:'potato', Netherlands:'potato', Luxembourg:'wheat',
  Germany:'wheat', Switzerland:'wheat', Liechtenstein:'wheat', Austria:'wheat', Italy:'wheat',
  SanMarino:'wheat', Vatican:'wheat', Malta:'wheat', Poland:'potato', Czechia:'wheat',
  Slovakia:'wheat', Hungary:'wheat', Slovenia:'wheat', Croatia:'wheat', Bosnia:'wheat',
  Serbia:'wheat', Kosovo:'wheat', Montenegro:'wheat', Albania:'wheat', NorthMacedonia:'wheat',
  Greece:'wheat', Romania:'corn', Bulgaria:'wheat', Moldova:'corn', Ukraine:'wheat',
  Belarus:'potato', Estonia:'potato', Latvia:'potato', Lithuania:'potato', Cyprus:'wheat',
  Russia:'wheat', Siberia:'potato', Primorsky:'potato', Karafuto:'potato', Kamchatka:'potato',
  Turkey:'wheat', Georgia:'wheat', Armenia:'wheat', Azerbaijan:'wheat', Syria:'wheat',
  Lebanon:'wheat', Israel:'wheat', Jordan:'wheat', Iraq:'wheat', Iran:'wheat',
  SaudiArabia:'wheat', Yemen:'sorghum', Oman:'rice', UAE:'rice', Qatar:'rice',
  Bahrain:'rice', Kuwait:'rice', Kazakhstan:'wheat', Uzbekistan:'wheat', Turkmenistan:'wheat',
  Kyrgyzstan:'wheat', Tajikistan:'wheat', Afghanistan:'wheat', Pakistan:'wheat', India:'rice',
  Nepal:'rice', Bhutan:'rice', Bangladesh:'rice', SriLanka:'rice', Maldives:'rice',
  Mongolia:'wheat', China:'wheat', ChinaNortheast:'rice', Tibet:'barley', Xinjiang:'wheat', NorthKorea:'rice', SouthKorea:'rice', Japan:'rice',
  Taiwan:'rice', Vietnam:'rice', Laos:'rice', Cambodia:'rice', Thailand:'rice',
  Myanmar:'rice', Malaysia:'rice', Singapore:'rice', Brunei:'rice', Philippines:'rice',
  Indonesia:'rice', TimorLeste:'corn',
  Australia:'wheat', NewZealand:'potato', PapuaNewGuinea:'taro', SolomonIslands:'taro',
  Fiji:'taro', Palau:'taro', Micronesia:'taro', MarshallIslands:'taro',
  Egypt:'wheat', Libya:'wheat', Tunisia:'wheat', Algeria:'wheat', Morocco:'wheat',
  Sudan:'sorghum', Mauritania:'millet', Mali:'millet', Niger:'millet', Chad:'millet',
  Senegal:'millet', Gambia:'rice', CapeVerde:'corn', GuineaBissau:'rice', Guinea:'rice',
  SierraLeone:'rice', Liberia:'rice', IvoryCoast:'yam', BurkinaFaso:'sorghum', Ghana:'yam',
  Togo:'yam', Benin:'yam', Nigeria:'yam', Cameroon:'cassava', CentralAfricanRepublic:'cassava',
  EquatorialGuinea:'cassava', SaoTomeAndPrincipe:'cassava', Gabon:'cassava', Congo:'cassava',
  DRC:'cassava', Eritrea:'sorghum', Djibouti:'sorghum', Ethiopia:'teff', Somalia:'sorghum',
  SouthSudan:'sorghum', Uganda:'cassava', Kenya:'corn', Rwanda:'cassava', Burundi:'cassava',
  Tanzania:'corn', Seychelles:'rice', Angola:'cassava', Zambia:'corn', Malawi:'corn',
  Mozambique:'cassava', Namibia:'millet', Botswana:'sorghum', Zimbabwe:'corn', SouthAfrica:'corn',
  Lesotho:'corn', Eswatini:'corn', Madagascar:'rice', Comoros:'cassava', Mauritius:'rice',
  Antarctica:'potato',
};
// 海路距離データ（WTW-sea-distances.csv 由来。北極海航路なし、陸路隣接ペアは0）
// SEA_DIST_IDS の順で上三角行列を、1組=36進数3桁（km）で詰めたもの。'zzz'=海路なし（カスピ海から外洋など）。
const SEA_DIST_IDS = ["USA", "Canada", "Greenland", "Mexico", "Cuba", "Panama", "Colombia", "Venezuela", "Guyana", "Suriname", "Ecuador", "Peru", "Brazil", "Chile", "Argentina", "Uruguay", "Iceland", "UK", "Ireland", "Norway", "Sweden", "Finland", "Denmark", "Portugal", "Spain", "France", "Monaco", "Belgium", "Netherlands", "Germany", "Italy", "Malta", "Poland", "Slovenia", "Croatia", "Bosnia", "Montenegro", "Albania", "Greece", "Romania", "Bulgaria", "Ukraine", "Estonia", "Latvia", "Lithuania", "Cyprus", "Russia", "Siberia", "Primorsky", "Karafuto", "Kamchatka", "Turkey", "Georgia", "Azerbaijan", "Syria", "Lebanon", "Israel", "Iraq", "Iran", "SaudiArabia", "Yemen", "Oman", "UAE", "Qatar", "Bahrain", "Kuwait", "Kazakhstan", "Turkmenistan", "Pakistan", "India", "Bangladesh", "SriLanka", "Maldives", "China", "ChinaNortheast", "NorthKorea", "SouthKorea", "Japan", "Taiwan", "Vietnam", "Cambodia", "Thailand", "Myanmar", "Malaysia", "Singapore", "Brunei", "Philippines", "Indonesia", "TimorLeste", "Australia", "NewZealand", "PapuaNewGuinea", "SolomonIslands", "Fiji", "Palau", "Micronesia", "MarshallIslands", "Egypt", "Libya", "Tunisia", "Algeria", "Morocco", "Sudan", "Mauritania", "Senegal", "Gambia", "CapeVerde", "GuineaBissau", "Guinea", "SierraLeone", "Liberia", "IvoryCoast", "Ghana", "Togo", "Benin", "Nigeria", "Cameroon", "EquatorialGuinea", "SaoTomeAndPrincipe", "Gabon", "Congo", "DRC", "Eritrea", "Djibouti", "Somalia", "Kenya", "Tanzania", "Seychelles", "Angola", "Mozambique", "Namibia", "SouthAfrica", "Madagascar", "Comoros", "Mauritius", "Antarctica"];
const SEA_DIST_PACKED =
  '00029t00002h1fh15a1ih2cv2ns3fw4fp32h61284x7tl37s3fr3jj49s4ov5jd4kc2fe3n13u95ex4br4dm4nn5ae5oo5106qr6cv6cv6av66f65n7l87g5' +
  '7pz5gg5c25b470i5a30050051pw0kh6sk845zzz78v79i79oe5jd01du4d2scybdcddsgduye3wzzzzzzcof9pnayxakdb0i3vf3vf2t72yl1u348q5k96jk' +
  '6mj6vl5qzaj163j4iw4e75ys4yn5hv3k13nx3jp4d72it1ig6no5t65974h744vems48u4jt4p23yf4rz4zj5735fv5vi6a26pi6r06tg7927747797f27r3' +
  '7x9e1jdztd9idagcqxc7l7vwb2h89e96wbukcn1bl381r08h1lp21u37m2rz2dj30439b4zb5z43ir7kh8827wp1uf2472a82wz3cc46t37s1km2os2ol4hj' +
  '35p37l3ba4cz4r93og5tc5fh5fh5dh5905886nu6iq6sk43w3zi3yk6343xk2v72v74l83dm5v576qzzz6bg6c46c9gv3fvxfiuehgex3g1lgi0gkigtgzzz' +
  'zzzfuycw6e5gdqwe716qr6qr5ok5tx4pf7428fl9ew9hw9qy8pwdpk8yw7e87vs95b8lx8u278372d6xc7gz66w58k5q94vr4bs3js386fs83em3q33vq37k' +
  '3ys46f4dz4ms52f5h05wg5xx60e6fz6e16e66m06y0746f6zf5acyhcr8c7pcf772uaj97gc8k6bbdc3tcgf9qd4l93y551n4l14394m04psfpzeei4sjaiy' +
  '9138pq06m1461f31471uq2p71q61uv2aw1zo4a21zg1uu1tz45j4jt26u5lw58058056051k50s6gd6ba6l42mb2hw2gz5vn2fyn5sn5snrbo8d5np6zazzz' +
  '64064n64thhdgi7g54f3qfjdgnuh4ah6rhfqzzzzzzgj3fqehp8g09f63lgolgompwmaxllvlikld2loghdyhc7hghhypkv1jwngxgibygiigivjosjfji8q' +
  'jsekl1kmg5it4ob44c3cc329geh3ra46s4fe3ws4jq4s34zn58m5o962u6i96jr6m771t6zv70077t7ju7q0ft9frjdkqddictzd1h7oob5i82696gbxmcq3' +
  'd2oajf04a0xf0n91kv2ow2zs12b1wa3eo3mz6q48815j85r75uy6l770b7us6vr4jc5g965o7hm6n66p26z37d27rc7cg8tf8fk8fk8dk89388b9nx9it9sn' +
  '7rw7ni7mk9377lj4t04t06fn5bf8v8a6tzzz9bj9c79cci2zh3sgqpfpbg4yh9ghpvhsdi1bzzzzzzh4pe85fhff2vfiz8kg8kg7i87nm6iz8xra9ab8lbbk' +
  'bkma87f1jaqs9648x7aha8xl77y7wu7946jb8v76vt60a8qc7vu7bv6jp5meh035m65sd5w252f5yc65d6cx6lk7177fs7v87wp7z68er8ct8cz8ks8ws92y' +
  'geugd5e6cdz4dfkdn291mbr49f4a1mcj8dbodoa7420vl0kv0rv1p7204e7ccvv2et90c7ih7744vn52e5595x26bw76d67c3pp4ir5fe6mt5x35yy6906i9' +
  '6wj6o07ym7kr7kr7ir7ea7di8t48o08xu73h6z26y588e6x4me0me0n5vmpq80f9c0zzz8gq8he8hjh21g2vfpseoef41g8igoygrfh0ezzzzzzg3sfb2h9w' +
  'fkxeqskyrkyrm7zlt0l3yl0mkv5l6jgymgwvh15hjdkd4jeqgi4hv0fsyf08im5hwwgq3jahjh8j3u7vj7116h25ou4jzfz64jr4q74tx40a4w75385ar5jf' +
  '5z26dm6t26uk6x07cm7ao7at7im7un80tfdxfc7d5ecy6cencm57zhaq78cz90pbiacarcnd90s0000q31ur25o0i60wj2kk2ns5vo7el5yi62462p6yd7ck' +
  '8717804j359r6bn7fb6tt6vp75q7ar7p17oo8r48d98d98b986s8609lm9gi9qd8447zq7ys90w7xs8j68j6a5n91l8sxa4jzzz99899w9a1h9igacfx9evv' +
  'fbigfzgwfgywh7vzzzzzzgb8fijhhdfseey8caccacb85bdia8vcnndz6eyhf1hfajdh8hque11cqmbwuddaaup8l8ar29rz8rjc1m9q58ww8o17tj79k6ha' +
  '5a7g6m59h55r56y4jw5955f85ms5ve6b16pm75276j7907ol7mn7mt7um86n8ctflefjodcvd5ncm4ctm8bgaxo8md985bprci8cut6b700015w1gt0000ii' +
  '1vp29r5ho6pp5fr5j15j06fc6tj7o06oz3xk4my5rg6te69u6bp6lq6ov73475n8577rc7rc7pc7kv7k38zp8um94g7l47gp7fs8ez7er8sq8sqaf89b6871' +
  '9imzzz8nc8nz8o5gkmflgf8de6zemmfr4g7jga1gizzzzzzzfmdetngsif3ie9dcjxcjxbhqbn3aigcx8e8rf58f68fh9dlqh1ze5kczsbyndbpaqh8efarh' +
  '9qa8pccaz9uh93h82577n6nn5vc4mvfhr4lr4i04j63w84kd4qd4xw56j5m660q6g66ho6k46zq6xs6xx75q7hr7nxewieutco0cgrbx8c4q7mka8s7xh8ja' +
  'b0wbtcc5y5x60000b2cnnbc60t77gn5yr5nf4x14xm4wo5ui68n7346443973x554j64l5n55p15z26026ec6ks7gf72j72j70j6w36vb8aw85t8fn7086vu' +
  '6uw7q66tvkuakualm5l617i88ttzzz7yj7z67zcficej5e62d4pdkceotf59f7qfgpzzzzzzek2drdfq7e18d72jf2jf2ko9k9bjk9jgxjbgjmufexfd6fhf' +
  'fzoitfhv0eyfgbae99dgjh2ggd7f6ehqrhxihk47dc6iu5yv56j3vtefg3ta3pa3pz33z3pn3t73x24554ks4zd5et5ga5ir5yc5we5wk64d6ge6mkdu8dsi' +
  'blpbehauyb2g6l796h6v67gz9ylar2b3n7h3000cc5b0o0hl7555na5bx5es5ag55a67f6lg7fx6c03fn3u25bo6545uw5ws66t60l6ev6xk7gy732732712' +
  '6wm6vu8bf86c8g67d178m77p7qp76okitkitlaokuk7ir8uczzz7z27zp7zvf6ue7odulct7d8uedbetrew8f57zzzzzze8ldfvfepdpqcvlj3kj3kkcsjxt' +
  'j8rj5gizyjbcf3ff1of5yfo6ihxhjjemyfztdxrd51gqzg1peuwhfahm1h8n7dv6jd5ze56y3rae3z3o93k13kr2yw3kc3nu3r13v649w4oh53x55e57v5ng' +
  '5li5ln5th65h6bndiqdh0ba7b2zajgaqy6ab8v06jp75i9n3afkas675lc1capv0006uc5cg5145h755r52067o6h57bm66x3gv3ly5655xv5pt5rp61q5tb' +
  '67l6ta79o6vt6vt6tt6pc6ok8467z288x78q74c73e7jg72dk7zk7zkzukjq7bh8n3zzz7rs7sg7slew1dwudjrciecy1e2ieiyelfeuezzzzzzdxrd52f3w' +
  'dexckrisrisrk1yjn0ixyiumip5j0jesmeqvev4fddi74h8pec4fozdmycu8gg5fqwek3h4ghb7gxt76l6c35s44zo3iodt53fa3ax3bo2pv3b63en3hs3lv' +
  '3z84dt4t94uq4x75cs5au5b05it5uu60xd7wd67azeas6a8nag55zn8k668v6uo9caa4rahc6us00073r1t150y6xtg3cffyffygisgp5hjngexdmddcxfcz' +
  'fn6fxufzpg9qfimfwwh1agyzgl4gl4gj3gengdvhtghodhy7hgqhcchbeh8qhad8428429q78mhh0sicdzzzhh3hhqhhwht8gu1ggyffkfv7gzphg4himhrk' +
  'zzzzzzguyfxfh6pg15f7ebuobuoashaxu9ssc7zdjiec2ed2eo3cskgqtdcec6uaz1cbb9s27hz9qw8pz7pebi191b8acgvwg1efhfeovcvngqccffc45c6z' +
  'c2bc0ybylbtvbqtbr7c0kcarcbzcdcceubxxc3ic0vbz8bxfg53g3edwldpdd5tddbb31bhdaiya97c32d1xczx5gg5sa0003ph5mcerve4ge4hf7bfdog86' +
  'f3gcavc1ge1ieboemdeo8ey9e75elffptfnif9mf9mf7mf36f2eghzgcwgmqg59g0vfzxfx9fyw95f95farw9nufpbh0wzzzg5mg69g6fghqfikf5he43ejq' +
  'fo8g4ng75gg3zzzzzzfjhenagdhepodvxcwlcwlbuebzrav4d9welffh1fi1fqpdxjg7tehddbqbuod089yr7n9ago9eo8cecmxa6a9fbfkfepxe5ydddbk6' +
  'fevb3yasoaviaquaphan4aieafcafqap3azab0ib1vb3damfas1apeanralyetmerxcl4cdvbucc1u9rka5w97g8xqarlbqgbog44z1ur0b70005fg4ov4pb' +
  '5rk5xy6sf5nq2v22ln4lr4vz56m58i5ij4rg55q6a267t5ty5ty5rx5nh5mp72a6x77716pj6l56k76hk6j6faefaeg29fm569m7l7zzz6px6qk6qqbpcaq5' +
  'ad29bo9rbavtbc9beqbnozzzzzzar29ycbx7a889e2fhlfhlgieg2xe6ifjgfdzfpdblxbk5bofc6oevydxkb5fcef9gc7wnbikatb9midtbcdmc0864q5a8' +
  '4q93xo24kamg1oj1f51g61b61f21ib1kt1on1xs2cd2rt2ta2vr3bc31f31l39f3l63r4a179zi7sp7lh71x79f3c95dh3b73pm65l6y17an2bm0001oeawc' +
  'a8ya8xbbvbi9ccqb818fp86aa64agoaqxastb2uac4aqebudbshbembembcmb85b7dcmzchvcrqc9uc5fc4ic29c3haplaplcbtb80buad5wzzzcalcb9cbe' +
  'culbvebibagyawlc12chicjzcsyzzzzzzbwbb0scr9b3da9kdmjdmjde5djibondefdlne3ac1cc4zc3vcm3d3mc1ha1lb5l78t5l396h8em77abo19xe9i9' +
  'bpeauwaax9id7p8brp7946xw70p6vu6uq6sf6nq6m96nt6y779j7as7cc7ek6xm73770v6z96xgb6gb4r8xy8qq8778ep63j6iq5ju5ab74s83b82g0l9000' +
  '9eg8r38r29u0a0dauv9q56xw6oh8o88yx9929ax9ky8ud98naciaaq9wv9wv9uv9qe9pmb58b05b9zaryankammakialld7ld7ldzgdjcacjbo5zzzasvati' +
  'atncqkbrebebacxaskbx1cdhcfycoxzzzzzzbsaax3cnuazua60dvfdvfefle04c3pdoqdrte9gbyrc2fc1acjjd9sc7na7rbaw7e55u39fz8qi7jpbu7aat' +
  '9xfa7o9d58t680m67ibno5rf5g85j15e35d35as56356l5bx5oi61x63a65a6fa5y763766266y663b2gb0q8tx8mp8368ao5k26ep5b356570x7za7z90mb' +
  '9348fq8fp9in9p1aji9et6mj6d58cw8nk8xp8zl99m8j18xba159ze9li9li9ji9f29eaatvaosaymagmac7abaa95aa9f4gf4gfwbfg7a17bcszzzahiai5' +
  'aibctrbulbhiag4avrc08cgocj5cs4zzzzzzbvib2sd1mbcnaiififfifgcgfwze0kfkafetfq7cnfcohcpyd86ewsdydbw7cgn9ae7qobcmanc9gkdqic7o' +
  'bua9wb91t8hu7p95w5bqw5g254v57o52r51q4zf4uq4v850u5dk5r55sj5uk65b5o75t55wd5xm5wvb5nb3x8x48pw86d8dv5bo6hx5475227a082h8f227p' +
  '0ia0s80st1dh27y18x1wt1rn1go3t61gf1c31ck3on42x1pl5504r54r54p44ko4jw5zh5ue64825120n1zp5er1yon0gn0gnlzoar56t6iezzz5n45nr5nx' +
  'hc1gcvfzseyefe1giigyyh1fhaezzzzzzgdsfl2hjwfuxf0slbclbcmkkm5llgjld8l7qlj5h8mh6vhb5htdkppjrbgs4i6ngd6gw8jjgjswim3jn2kfpkzt' +
  '51x47f3ng2vg2ldg953ln4154a33zd4ee4mr4ub53a5ix5xi6cy6ef6gw6wh6uj6up72i7ei7kofnxfm7dfed86concw57jcb077wu914bsackrcxdaws000' +
  '07h0lh1fy0ex0pn0hx00x2m902702p09u2hq2w00xl3y33k73k73i73dr3cz4sk4nh4xb1d118n17p47u16om2km2kmo3ncv3zw5bhzzz4g74gu4h0ge5fez' +
  'f1we0ieg5fkng12g3kgcizzzzzzffwen6gm1ex1e2wkdhkdhlmol7qkiokfck9vkl9gaqg8zgd9gvijruitffu9h8rffag8tillj5hhypip6jhtkcf3v030i' +
  '2gj1oj1egfba2nq3393c73543gj3ow3wf45f4l24zm5f25gk5j05yl5wo5wt64m6gn6mteq1eocchjcaabqrby96lga2b6yy838aufbmvbzha5l0ui18i22z' +
  '13z0sq0mz09z2p70p70r31142ko2yx1kn4113n53n53l53gp3fw4vi4qf5092031vp1ur4as1tqm49m49mpsnek42u5efzzz4j54js4jygfufgof3le27ehu' +
  'fmbg2rg58ge7zzzzzzfhleovgnpeyqe4lkf5kf5lodl9fkkdkh1kbjkmygcfgaogeygx6jtiiv4fvxhagfgzg8uin9j5ihypiqvjjikcf3xy33g2jh1rh1hd' +
  'fcz2pg34y3dw3673i73qk3y44734mq51b5gr5i85kp60a5yc5yi66b6ic6oierqeq0cj7cbzbsgbzy6n5a4070n84xaw3bokc16a6s0000y80351ra1iq0ll' +
  '3nx0kp0cg07r3jd3xn0fv4zq4lv4lv4jv4fe4em5u85p45yy0vb0qx0pz59i000n4on4onq8of051j6d4zzz5hu5ii5inhgagh3g40f2mfi9gmrh36h5ohem' +
  'zzzzzzgi0fpaho5fz6f50lfllflmosm9ulkslhglbzlndhcvhb3hfdhxmktyjvjgwdiavghehbojnpk8cj1jjrakjxlf94wn4253i62q62g3gde3pr4594eb' +
  '47i4in4r04yj57j5n661q6h66io6l470p6ys6yx76q7ir7oxfs5fqgdjndcfcsvd0d7nkb4f81295cbwjcozd1lb7t0000051xo1p40r23ua0q40hq0213pr' +
  '44002k5644s84s84q84ls4kz60l5vi65c03k02z04v5fv05hnb2nb2nwlold57x6jizzz5o85ov5p1hmngnhgaef90fongt4h9khc1hl0zzzzzzgoefvohui' +
  'g5jfbdllyllymv6mg7lr5lnulicltrhj8hhhhlri3zl0bk1xh2qih9gnshi1ju2kepj7wjxokqblln53148j3ok2wk2mggjr3w44bn4ko4dv4p04xd54x5dw' +
  '5tj6846nk6p16ri77375575a7d47p47vafyjfwtdq0discz9d6r7tybat87g9bqc2wcvdd7zbe70i12s52jl1lj4or1kl1c70lk4k84yi0fl60l5mq5mq5kp' +
  '5g95fh6v26pz6zt01805q0br6ac000o5jo5jor2pfu62e7dzzzz6ip6jc6jiih4hhyh4vg3hgj4hnli41i6iifhzzzzzzhivgq5iozh00g5vmggmggnpnnap' +
  'mlnmibmctmo8idpibyig8iygluskwehx8jbqhi9icjkojl97k2eks5lksmg45xi5304j13r13gyhe94ql5645f658d5jh5ru5ze68d6o072l7i17ji7lz81k' +
  '7zm7zs87l8jm8psgt0graekhed9dtqe188ofc5a91xa67cxddpue2gc8o1ng1ew0gi3k20fk05m0003fj3ts02n4vw4i04i04g04bk4ar5qd5la5v40f50ar' +
  '09i55n07sn0un0unmdob54xp69azzz5e05en5ethcfgd9g06eysfefgiwgzch1thaszzzzzzge5flghkafvbf15lbqlbqmkym5zlgxldml84ljjh90h79hbj' +
  'htrkq3jrpgsii71gdkh7tjjuk4hixojngkg3lbf4st3yb3eb2mc2c8g9j3lw41f4ag43n4es4n54up53o5jb5xw6dc6et6ha6wv6ux6v272w7ew7l2fobfml' +
  'dfsd8kcp1cwj7jqb0l7x891ibsocl5cxrb3z0000l61c316c1871i917k1lt29s2nx2a12a128123l22s3ie3db3n52p82ku2jw2xo2ivk6tk6tksclh42pq' +
  '41bzzz36136o36ueiedj8d65c4rckedove5be7segrzzzzzzdk4crfeq9d1ac74ihpihpjqxjbyimwijkie3ipheezed8ehhezqhw2gxodyhfczdjjef8gpt' +
  'hbwg53gtfhm2iiu2ku1qc16d0ed04hdfi0rz17i1gf1aa1kr1t420o29n2pa33v3ja3ks3n842u40w41148u4kv4r1cuacskalraej9v0a2i4pp86j53767g' +
  '8yn9r4a3p8a00000a70xs0zn19p0800rr2181tu1fz1fz1dz19i18q2oc2j82t22go2ca2bc23m2abjxzjxzkjil8a1vn378zzz2by2cm2cre9kdaecxbbvx' +
  'cbkdg1dwhdyye7xzzzzzzdbacilehfcsgbyai8vi8vji3j34ie2iari59igoe65e4ee8oeqwhn8goudpnf46dape5tggzh2hfvogklhd8i9f1qr0wb0d200l' +
  '000d6o0jk0z317l10v1bx1ka1ru20t2gg2v13ah3by3ef3u03s23s74004c14i7clgcjqacxa5p9m69to4gv7xq4ud5yn8pt9ia9uw80m00000001j0b9000' +
  '0k61371m918e18e16e11x1152gr2bn2lh1in1e91db1w11calyilyimk2n8u1o22znzzz24d251256ga4faxexudwgec3fglfx1fzig8gzzzzzzfbuej4ghz' +
  'et0dyuk9fk9fliml3okemkbak5tkh7g6pg4xg97grgjnsipefq7h4pfb8g5vihjj2jhvqil5jdrk9h1j60qx0co0da0quf782j92ys38531l3ch3ku3sd41d' +
  '4h04vk5b05ci5ey5uk5sm5sr60k6cl6irelzekacdhc69bmpbu76he9y96uw7z6aqdbiubvfa1q32y34u3ev0070w646f1y91ke1ke1ie1dx1d52sr2nn2xi' +
  '4lv4hh4gj2812ymm72m72mslnhd2023bozzz2gd2h12h6ginfjhf6ee50eknfp5g5kg82gh0zzzzzzfkeerogqjf1je7ekhzkhzlr6lc8kn6kjukedkprgf8' +
  'gdhghrh00jwcixxfyrhd9fjsgg1iq3jcpi5witojmbkjn1v710q0ji0j50z6ffs2rt37c3gp3av3l13te40x49x4pk5445jk5l25ni63361661b6946l56rb' +
  'eujesucm1cesbv9c2r6pya6t73g87qayxbrdc3zaaa0000ab2yf3cp1294es40x40x3yw3ug3to5995465e01hp1db1cd4oj1bcmjqmjqn59nu14gl5s6zzz' +
  '4ww4xj4xpgvbfw5fj2ehoexbg1sgi8gkpgtozzzzzzfx2f4ch36fe7ek2kunkunm3ulowkzukwikr0l2fgrwgq5gufhcnk90jalgbfhpxfwggqqj2qjneigl' +
  'j6cjyzkub4bp3h72x82581v5fsg34s3kb3td3mk3xo4614dl4mk5275gs5w85xp6066fr6dt6dz6ls6xt73zf77f5hcyocrgc7xcff72majh7g48kebbkc41' +
  'cgnamv00030a3ek0tu4gn42s42s40s3wb3vj5b55625fw19b14x13z4qf12ymlmmlmn75nvx4ig5u2zzz4ys4zf4zkgx7fy1fkyejkez7g3ogk4gmlgvkzzz' +
  'zzzfyxf68h52fg3elxkwikwim5qlqrl1pkydkswl4agtsgs1gwbhejkavjchgdahrsfycgslj4mjp9iigj88k0vkw64dl3j22z32741x0fub36o3m63v83of' +
  '3zk47x4fh4og5435io5y35zl6216hn6fp6fu6nn6zo75uf93f7dd0kctcc9tchb74ialc7i08m9bdgc5xciiaor3ac3ol0004qp4ct4ct4at46d45k5l65g3' +
  '5px0io0ea0d350g0b0mvnmvnnh6o5y4si643zzz58t59g59mh78g82fuzetlf98gdpgu5gwmh5lzzzzzzg8yfg9hf3fq4evyl6jl6jmfrm0slbql8fl2xlec' +
  'h3th22h6chokkkwjmignbi1ug8dh2mjenjzaishji9kawl684nm3t43942h5271g4c3gp3w84593yg49l4hy4pi4yh5e45sp68569m6c36ro6pq6pv6xp79p' +
  '7fvfj4fhedald3dcjucrc7ejave7s18wbbnhcfycskays02a41v00000c03k02y02102v1ps1kp1uj4hc4cx4c01531vnm2jm2jmo2ncu0x428pzzz1df1e2' +
  '1e8ge4feyf1ve0heg4fklg11g3igchzzzzzzffuen5glzex0e2ukdfkdflmnl7okimkfbk9tkl7gapg8ygd8gvgjrsitefu7h8pff9gbiiljj86i1dip5jhs' +
  'kf30th06d01y04u0tmfb82na32s3c536b3gh3ou3we45d4l04zl5f05gi5iy5yk5wm5wr64k6gl6mreq0eoachhca9bqqby86lfa296yx837audbmubzfa5q' +
  '4g51100n50n50l50go0fw1tx1ou1yo4vl4r74q91971zsmgsmgsn2cnr41192cuzzz1hk1i71idgseft7fg4eeqeuefyvgfbghsgqqzzzzzzfu4f1fh09fba' +
  'eh4krpkrpm0wllykwwktkko3kzhgozgn7grhh9qk62j7og8hhmzftjgpsiztjmgifnj3fjw2ktd0wb08e06r0f517vfpi31j3h23qf3kl3ur4344an4jn4za' +
  '5du5ta5us5x86cu6aw6b16iu6uv711f49f2kcvrcojc50cch6zoagj7d68hgb8nc14cdpak05i854d54d52d4xw4x46cq67m6hg09u04j0335s0000nn6nn6' +
  'o8qoxi5k16vmzzz60c610615hysgzlgmifl4g0rh59hloho6hx4zzzzzzh0ig7si6nghofnily3ly3n7amscm3alzyluhm5vhvdhtlhxvig4lcgke1hevitd' +
  'gzwhu6k67kqujk1k9sl2flxr5f54kn40o38o2ylgvw4894nr4wt4q051559i5h15q165o6k86zo71673m7j77ha7hf7p881987fgang8ye25duxdbddiv862' +
  'bmx8jk9nucf1d7hdk3bqb0000el0g90j10mt2c42712gv5xo5ta5sc1re2hzniwniwo4fot71jf2v1zzz1zr20e20khuhgvagi7fgufwhh0yhhehjvhsuzzz' +
  'zzzgw7g3ii2cgddfj7ltsltsn30mo1lyzlvnlq6m1khr2hpbhtkibtl85k9rhakip2gvmhrvk1wkojjhqk5iky5lvg1g318o18v1h829ygrl43n4j54si4mo' +
  '4wu5575cq5lq61d6fx6vd6wv6zb7ex7cz7d47kx7wy834g6cg4ndxudqmd73del81rbim8f99jjcaqd37dfsbm300000002s08c1y81t522z5jt5ff5eh1di' +
  '243n50n50nqkofc15k2h5zzz1lv1mi1mohgmghfg4cf2yfilgn3h3ih60heyzzzzzzgicfpmhohfzif5clfxlfxmp4ma6ll4lhslcblnphd7hbfhfphxykua' +
  'jvvgwpib7ghqhdzjo1kanj3vjrmkk9lhl1270ut0uz13d1w3gdq3pr45a4en48t4iz4rc4yv57v5ni6226hi6j06lg7116z46z97727j37p9fshfqsdjzdcr' +
  'ct7d0p7nwb4r81e95obwvcpbd1xb8800002s08c1y81t522z5jt5ff5eh1di243n50n50nqkofc15k2h5zzz1lv1mi1mohgmghfg4cf2yfilgn3h3ih60hey' +
  'zzzzzzgicfpmhohfzif5clfxlfxmp4ma6ll4lhslcblnphd7hbfhfphxykuajvvgwpib7ghqhdzjo1kanj3vjrmkk9lhl1270ut0uz13d1w3gdq3pr45a4en' +
  '48t4iz4rc4yv57v5ni6226hi6j06lg7116z46z97727j37p9fshfqsdjzdcrct7d0p7nwb4r81e95obwvcpbd1xb8800005w1vr1qo20i5ht5df5ch1b221m' +
  'n30n30nojodb1332eozzz1je1k11k7helgffg2cf0yfglgl3h1ih40hcyzzzzzzggcfnmhmhfxhf3cldxldxmn4m86lj4lfslabllphb6h9fhdphvyksajtv' +
  'gupi97gfqhbzjm1k8nj1ujpmki9lfl0zq0sc0sz11d1u3gbq3nr43a4cn46s4gz4pc4wv55v5li6026fi6h06jg6z16x46x97527h37n9fqhfosdhzdaqcr7' +
  'cyp7lwb2r7ze93obuvcnbczxb680001oh1je1t85dc58y58013s1ucmykmyknk3o8v0vt27ezzz1c41cr1cxha5gayfxvewifc5ggmgx2gzjh8izzzzzzgbv' +
  'fj6hi0ft1eyvl9gl9gmiom3plenlbbl5ulh8h6qh4zh98hrhkntjpfgq8i4qgbah7jjhkk47ixejl6kdtlb40sg0l20oj0ww1pmg793jb3yt48642c4ci4kv' +
  '4se51e5h15vl6b16cj6ez6ul6sn6ss70l7cm7isfm1fkbddid6acmrcu97hfaya7ux8z7bqecivcvgb1r0ho0cl0mf5ck5865780a70njmxrmxrnjbo83000' +
  '10lzzz0ht0js0k1h9dga6fx3evpfbcgfugwagyrh7pzzzzzzgb3fiehh8fs9ey3l8ol8omhvm2xldvlajl52lggh5yh46h8ghqpkn1jongpgi3ygahh6rjgs' +
  'k3fiwmjkekd1lac08n0620nr0w41oug6h3ii3y147e41k4bq4k34rm50m5g95ut6a96br6e76tt6rv6s06zt7bu7i0fl8fjjdcqd5iclzctg7gnaxi7u58yf' +
  'bpmci3cuob0z0000006s66ns6mu1do057oddoddoywpno05e0nwzzz1lv1nd1njioyhpshcpgbbgqyhvfibviecinbzzzzzzhqpgxziwth7ugdpmoamoanxh' +
  'nijmthmq5mknmw2iljijsio2j6am2nl48i52jjkhq3imckwelj0kc7kzzlsmmpy1dg1d422g2bq34fhm34y45dn5n05h55rc5zo6786g86vu7af7pv7rc7tt' +
  '89e87g87m8ff8rg8xmh0ugz5escel3e1ke928w9cd499rae1d57dxoeaacgl0516n36io6hr18l09oo8ao8aottpil0000oazzz1gr1ia1ifijvhkph7mg68' +
  'glvhqci6si99ii8zzzzzzhlmgswirqh2rg8lmj6mj6nsendfmodml2mfkmqziggiepiizj17lxjkz5hzyjehhl0ih9kraldxk74kuwlnjmku18c1811xd26n' +
  '2zchgz4t158j5hw5c25m85ul6256b46qr75c7ks7m97oq84b82d82i8ac8mc8sigvrgu1en8eg0dwhe3z8r6c8194oa8yd04dsle57cbh6wx6si6rl1if000' +
  'oi4oi4p3npsf0af0lfzzz1ql1s41s9itphujhhggg2gvpi06igmij3is2zzzzzzhvgh2qj1khclgigmt0mt0o28nn9my7muwmpen0tiqaiojistjb1m7dl8z' +
  'i9sjobhuuir3l14lnrkgyl4qlxdmuo1i61hv2772gh396hqt52v5id5rr5lw5w264f6bz6ky70l7f67um7w37yk8e58c78cd8k68w692ch5lh3vex2epue6b' +
  'edt910chv9eiaisd9ye2fef1clb00005p67g000o2no2noo6pcy5zh7b3zzz6ft6gg6gmie8hf2h1zg0lgg8hkpi15i3miclzzzzzzhfygn9im3gx4g2ymdj' +
  'mdjnmrn7smiqmffm9xmlbiati92idcivklrwktihubj8uhfdi9mklnl6ajzhkp9lhwmd85um5034g43o53e1hbc4np5375c955g5gl5oy5wi65h6l46zp7f4' +
  '7gm7j27yo7wq7wv84o8gp8mvgq4goeehleaddqudyc8ljc2d8z1a3bcuhdmydzjc5s000632018ny8ny8ojsp8k5v376pzzz6be6c26c7i9uhangxkfw6gbt' +
  'hgbhwrhz8i86zzzzzzhbkgiuihpgsqfykm95m95nicn3emecmb0m5jmgxi6fi4ni8xir6lnikp3hpxj4fhayi58kh9l1wjv3kkvldhm8t5q74vp4bq3jq39n' +
  'h6y4jb4yt57v5125c75kk5s36136gq6va7aq7c87eo7ua7sc7sh80a8cb8ihglpgk0ed7e5zdmfdtx8h4bxz8um9ywcq3dijdv5c1d624000nxbnxboiup7m' +
  '5u675rzzz6ah6b46bai8wh9qgwnfv9gawhfdhvthyai79zzzzzzhamghxigrgrsfxmm87m87nhfn2gmdema3m4lmg0i5hi3qi80iq8lmkko6hozj3iha1i4a' +
  'kgbl0yju5kjxlckm7w5pa4us4as3it38ph604id4xw56x5045b95jm5r66056fs6ud79t7ba7dq7tc7re7rj7zc8bd8hjgksgj2ec9e51dlidt08g7bx18tp' +
  '9xzcp5dhmdu7c0g1jjnsnnsnoe6p2y02m1wlzzz03103704ti48h52grzfqlg68haqhr5htni2lzzzzzzh5zgd9ic4gn4fszm3km3kncrmxtm8rm5flzymbc' +
  'i0thz2i3cilllhxkjihkciyuh5di1mkbokyajrhkf9l7wm5808n0l51gb1r02jqh1d4de4sx52a4wf56m5ez5mi5vi6b56pp75576m7937oo7mr7mw7up86q' +
  '8cwgg4gefe7me0ddgudoc8bjbse8p19tbckidcydpkbvv003003ohtp6l0580000001rp1t81tei7v0elgvmfu8g9vhechushx9i6800008kh9lggwifqgqr' +
  'fwlm76m76ngen1fmcdm92m3kmezi4gi2pi6zip7lljkn5hnyj2hh90i39kfakzxjt4kiwlbjm6v1ja1iz28b2hl37oh4z4hc4wv55w4z35a85il5q55z46er' +
  '6tc78s7a97cp7sb7qd7qi7yb8ac8gigjrgi1eb8e40dkhdrz8f6bw08so9wyco4dgldt6bzf000003001nkpowazzzo10o1no1tcozbjgcdkbm7bhqbvtcbw' +
  'cedcnczzzzzzb7v8939id93t9jy19b0000000bh00j1nh2y73y64154a73cp92h3lj20937o4fl4pe7a53v04he5mc3472zh30wdjxmlbm1cl8rjfad67iyq' +
  'il6iorj1gif4i7bhxzhknhhfheqhf9hegh2tgx3gmygqsg9wg60g3eckzcj9bsyc6sbyqar1f43bxce03cj1b59bmca4j9mm000001nkpowazzzo10o1no1t' +
  'cozbjgcdkbm7bhqbvtcbwcedcnczzzzzzb7v8939id93t9jy0xc0000000jg0p01e02y73y64154a73cp92h3lj20937o4fl4pe7a53v04he5mc3472zh30w' +
  'djxmlbm1cl8rjfad67iyqil6iorj1gif4i7bhxzhknhhfheqhf9hegh2tgx3gmygqsg9wg60g3eckzcj9bsyc6sbyqar1f43bxce03cj1b59bmca4j9mm0mw' +
  'o68phtzzzomjon6oncdaic50cz3c7qc3achccxfczwd8vzzzzzzbte8uma3w9pca5h1vs1vs0tl0yy0182933kn4jy4mx4vz3ye9o04792lv3t75145ax7m2' +
  '47l4te5y53mv3cc3cre5gn6ummvluak0tdrqjk9j6qjabjmzj0nisuijii66i2yi09i0si00hodhimh8hhcbgvfgrjgoyd6id4scehcscck9bckfpmciveln' +
  'd4kbqtc7vaq29ypov0q6lzzzpbbpbypc4dzactsdnvcwics2d64dm7doodxnzzzzzzci69jeasoae4au92x62x61uz20c0vv3ah4m15lc5ob5xd4wcacs55b' +
  '3kn4jn5ri5xe7js4ix4uu5u342z3n43adeu8nvmnbnmj2kplegik91jvijz3kbrjpfjhmj8aiuyirqip1ipkiosid5i7ehx9i13hk7hgbhdqdvadtkd39dh4' +
  'd91c1cgeed7nfafdtccflcwnbeua1a000zzz00003w097hwagx4gk1finfyah2rhj7hlohunzzzzzzgy0g5bi45gf6fl0lvllvln4tmpum0slxhlrzm3dhsv' +
  'hr4hveidml9ykbkhcdiqvgxfhtok3pkqcjjjk7bkzylx90cz0f819s1j12brgte45g4ky4ub4oh4yn5705ek5nj6366hr6x66yo7147gq7es7ex7mq7yr84x' +
  'g86g6gdzndsfd8wdge83lbkf8h39lcccjd50dhlbnwzzz24r26a26fj7vi8phvmgu8h9vieciusix9j68zzzzzzi9mhgwjfqhqrgwmn76n76ogeo1gncen92' +
  'n3knezj4gj2pj6zjp7mljln5inyk2hi90j59lfam1xkv4liwmbjn8u1wc1w12ld2un3nci505h15wj65x6026a86il6q56z47er7tc88s8a98cq8sb8qd8qj' +
  '8yc9ad9gihjrhi1fb8f40ekherz9f6cw19soawydo4eglet7czhzzzzzzzzzzzz000zzzzzzzzzzzzzzzzzzzzz04t03rzzzzzzzzzzzzzzzzzzzzzzzzzzz' +
  'zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz' +
  'zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz00004giclhdfh0cfyygelhj2hzii1ziayzzzzzzhebglmikggvhg1bmbwmbwnl4' +
  'n65mh3mdsm8amjpi96i7fibpitxlq9krvhsoj77hdqi9zkk0l6njzuknmlg9mdk0ar0u21q31zd2s2h9p4lr5195am54s5ey5nb5uv63u6jh6y27di7ez7hg' +
  '7x17v37v88318f28l8gohgmrefye8qdp7dwp8jwc0r8xea1ocsudlbdxxc47000id8he2h0zfzlgf8hjpi05i2miblzzzzzzhezgm9il3gw4g1zmckmcknlr' +
  'n6tmhrmefm8xmkci9ti82icciuklqxksihtcj7uhediamkknl7ak0hko9lgwme805p0qa1nr2002sphad4me51x5ba55f5fm5ny5vi64i6k46yp7e57fm7i3' +
  '7xo7vq7vw83p8fq8lwgp4gnfegme9ddpudxc8kjc1e8y1a2bcthdlydykc4videhe8h15fzrgfehjvi0bi2sibrzzzzzzhf4gmfil9gwag24mcpmcpnlxn6y' +
  'mhwmelm93mkii9zi88iciiuqlr2ksohthj80hejiaskktl7gk0nkoflh2med0000nm1no2062svhai4mk5225bf55l5fr5o45vo64n6ka6yv7eb7fs7i87xu' +
  '7vw7w183u8fv8m1gpagnkegre9jdq0dxi8kpc1j8y7a2hctndm4dypc5000003321x0oq0iy0cr0bi000zzzzzz17g1rb55j3bi2x4azwazwc93bu5b53b1r' +
  'aw9b7o51q4u754a5mjae99fu4po7pn78bbhu98ialrcc79bla48c6240mgwwgcxfkcdqv3mwdabcwsd0ddd1cqpciwc9kbw8bt0bqbbqubq2befb8oayjb2d' +
  'alhahlaf031o3072dj3xc47x3ke9fo4oc8bp6ax4hj4n843u8t203112r01d01n03b03x00p0bu0000000jb4012601v39ud9udb3kaom9zk9w89qra253w7' +
  '3oo3yr4h098q8ac3k56k562safn8309g9b6p8638ypb0j31gfxqfdqel6crp2nqcb5bxlc16cdvbrjbjqbaeax2atuar5aroaqvaf8a9i9zda369mb9if9ft' +
  '22h2101ec2y638r2l78gi3p67ci5br3ic3o234n7tk0000db00000000h000zzzzzz0w11fw4u43032lpaogaogbxobiqatoaqcakuaw94qb4is4sv5b3a2t' +
  '94f4e97e86wvb648x3aacc0s9069stbun007fknf0ne83cem03zby2bkibo3c0sbegb6naxbajzagrae2aeladsa259wf9ma9q399895c92q03f0b30th2l3' +
  '2vo2hy83f3c36zf4yo3593az33c7pl00018f1ou1rc20azzzzzz13o1f842r28q1ox9x49x4b6barda2b9yz9tia4w3yy3rf41i4jr9bh8d23mw6mv62r9yy' +
  '85r9izb9f88t91gb3a0noej9dzad6pbd80cqawoaj4ampazead2a599vx9il9fd9co9d79ce90r8v18kw8oq87u83y81c00t00j02n1jp1ua1df7212ap5y1' +
  '3xa23v29l1yt6np0000bn0e50n3zzzzzz0830my3ya2491le9sn9snb1uamw9xu9ui9p1a0f3uh3my3x14fa97088l3if6ie612a6l81a9ejb4z84c8wzayt' +
  '1ygeyweexdmcbsv1kqbcbaysb2cbf1aspakwabk9y89v09sb9su9s19gf9ao90j94d8nh8jl8gz0zh0y10fi1zc29x1qv7ho2qc6do4cx2ji2p82c872i00x' +
  '06w0fzzzzzzz0e90y54cd2ic23ma6pa6pbfxb0yabwa8la33aeh48j4114b44tc9l28mo3wi6wh6f4aoc8fc9slbj18if9b2bcw373g3dfjeequcxc2tdcgs' +
  'c39c6ucjibx6bpdbg2b2qaziawsaxbawjakwaf5a50a8u9ry9o39lh28526o1k033t3ee2qv8m53uu7i65hf3o03tp3ab7zj001093zzzzzz0ud1e84sg2yf' +
  '2k1amtamtbw0bh2as0aooaj6aul4on4h44r759ga1592r4cl7ck6v8b4r8vfa8obz48yi9r5bsz3njgjtfzuf79dds39tcx8cjpcnaczycdmc5tbwhbj5bfx' +
  'bd8bdrbczb1cavlalgapaa8ea4ia1x2ok2n420g3k93uu37b92l4b97ym5xu44g4a53qq8fz07uzzzzzz0wu1gp4ux30w2miapaapabyhbjjauhar5aloax2' +
  '4r44jl4to5bxa3n9584f27f16xpb788xxab5c1l90z9tmbvg3q0gmag2bf9rdg93caczpcm6cprd2fcg3c8abyzblnbifbfpbg8bfgb3tay2anxarraava70' +
  'a4e2r22pl22x3mq3xb39s9524dr81360b46x4cm3t88igzzzzzz15t1po53w39v2vhay8ay8c7gbshb3fb04aumb615034sk52n5kvacl9e74o17o076nbg7' +
  '96vak4cak99ya2lc4f3yzgv9gbafipdp83l9d8ocv4cypdbecp2ch9c7xbulbrdboobp7boebcrb71awwb0qajuafyadc3002yj2bv3vp46a3iq9e14mp8a1' +
  '69a4fv4ll4268rf000zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz' +
  'zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz' +
  'zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz' +
  'zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz0003of1ue1jl9is9isarzad19nz9kn9f59qk3km3d33n645f8x57yq' +
  '38k68j5r7a427re94nav37uh8n4aoy32cfymfenem3csl2oncc2byic23cesbsgbknbbbaxzauras1askarsag5aafa09a439n89jc9gq23e21x1f92z339n' +
  '2m48hf3q37df5co3j93oz35k7s300000s02h6k06k07t77e96p76lv6gd6rs0c40000gk0zc5yc4zy03839j31b7r94sm65v7wb4vp5oc7q63dxf5xelydtd' +
  'bzw307bjcb5tb9dbm2azqarxaila59a219zc9zv9z29ng9hp97k9be8ui8qm8o02ey2dh1pb30338w1v47op3dr6kq4ku2oc33x24s66m19d28f7t97t992h' +
  '8nj7yh7v57pn81213t0001g321m77m6981bs4it4al90k61w7f595l64z6xm8zg60hh4rgksfs8dyq5mrdi6d4nd88dkwcykcqrchgc44c0wby6bypbxxbma' +
  'bgjb6eba8atcaphamv51j4zt49p5925hu43o9nj5lt8jk6os4w55bt49b7dn0ic7eq7eq8nx88z7jx7gl7b37mi1cz1581hn2056t35uo14244f3nr8585nc' +
  '70l8r15qf6j28kw46gffsevte38c9r3sqbt7bfobj9bvxb9lb1sasgaf4abwa97a9qa8y9xb9rk9hf9l994d90h8xw37i35s2fo3iz3rr2dl7yk3vt6ul4zc' +
  '3673lu2jb67i7uu7uu9428p38017wq7r882n24l1x22762pe7976at1sk4kt41881d63h7gq97666k6z79113mmelme1nd93bfl38waz2aliap3b1rafga7n' +
  '9yb9kz9hr9f19fk9es9358xf8n98r38a886c83q2nn2ly1vq2pd2xw1jr74f31v60f45a2c82rw1pd5q200000003x07g00800013h16g1fi0v37de0ze0df' +
  '0zx2qh3516xd2zg44f5xd1x22183xcbutkw7kc8jjohq6bh4h9mgw3gzohccgq0gi7g8wfvkfscfpmfq5fpdfdqf80exuf1oektegxeebavvau6a3uahpa9m' +
  '91xdf0a88cb0aty9g69x88ff88r0000go10418g00013h16g1fi0v37de0ze2080zx2qh3516xd2zg44f5xd1x22183xcbutkw7kc8jjohq6bh4h9mgw3gzo' +
  'hccgq0gi7g8wfvkfscfpmfq5fpdfdqf80exuf1oektegxeebavvau6a3uahpa9m91xdf0a88cb0aty9g69x88ff88r0000cr13t2ej3eh3hh3qj2t08ml31u' +
  '1gl2re3zp4c27k33us4qk65b2r42ql450d41m5fllgksvizecqbiiui5ai8vilkhz8hrfhi3h4rh1jgyugzdgykgmxgh7g72gawfu0fq4fnic53c3dbd2bqw' +
  'biuab5eo7bhgdk7c35apdb6g9on9hz01h0qz21p31o34n3dp2g787n2p113s2cg3kr3x374r3fk4b75q52c22bg3pucp2lqgl6hkdxikfcbdi3whqchtxi6l' +
  'hk9hcgh35gptgmlgjvgkegjmg7zg29fs3fvxff2fb6f8kbq4bofay3bbyb3v9w6e99b2id59bo7aafarh99o9300301g72ai2dh2mj1mq7il1vo09x1ne2vp' +
  '3865i32862oc3vy1k318j1eic01l1ekhfjovhvdbmbheuh1ah4vhhjgv7gnege3g0rfxjfutfvcfukfixfd7f31f6veq0em4ejib12azda91amwaet974dk7' +
  'adgcg7az59lda2g8km7ta11o1za22a2bc1c97f91l602z1k22sd3586p82px3wp5sa1lc1rq3ugbwpky3ke3jljhs2bizhbigxyh1jhe8grwgk3garfxffu7' +
  'frhfs0fr8fflf9vezqf3jemoeiseg6axqaw1a5qajkabi93tdgvaa4ccvavt9i19z48ha8an0000520d208p79r0mh0pp0c52l031e6w93544mm6kh23r2s3' +
  '4z2br7kslk8mjg2hmkbdhh60gshgw2h8qgmegelg5afryfoqfm0fmjflrfa4f4deu8ey2eh6edbeapas9aqja08ae3a608ybdbda4mc7eaqc9ck9tm8bt855' +
  '00008q0cq7l612l17d0kz2tu3ct7dx3mr5497242le39q5mrc2ml3zkk0jrghxzbowhhfh3vh7ghk5gxtgq0ggog3cg04fxefxxfx5fliffsf5nf9gesleop' +
  'em3b3nb1yabnaphahf99qdmsag1cisb1q9nya518n78gk0000000l010t19n04d2kg33e7a23ns55972i2me3aq5nr5wogthg9ifgxdng5iyd6wctdcwyd9m' +
  'cnacfhc65bstbplbmwbnfbmnbb0b59av4ayyai2ae6abl4xp4w045v5595e13zu9c95hn88a6gp4rl57e3uu6gl0bn0x61en1je0cv32q3dl7py3yt5gb7e6' +
  '2xf3lr5ys5p5grqg7rff6dlp5bfd55crlcv6d7vcljcdqc4ebr2bnubl5blobkvb98b3iatdax7agbacfa9t4q64oh3yc4xq56i3sb9ai5ah86i6cl4kt50h' +
  '3w16k80020000110001ia1zj5ue23a3ks5in11w1q84395z8gw0gc0fjgdpz5lid9fcvvczgdc5cptci0c8obvcbs4bpebpybp5bdib7saxnb1gaklagpae3' +
  '50a4yk48g57t5gl42f9es5k58as6j84u459x3xd6j46rr5tc00j42x3up8kp5m06z98pp5p36hq8jk6hghe8gu9g1pe8763rdrnde4dhpdudd81d08cqxcdl' +
  'cadc7nc86c7ebvrbq0bfvbjpb2tayyawc5ii5gt4qo5q15yu4kn9x062e8t171g5cc5s54fl71c09c0ej24u2je6e92n344l62g1lq2a24n3b96kakjqliy1' +
  'h4javhgnzgagge1gqpg4dfwkfn9f9xf6pf3zf4if3qes3emdec7eg1dz5dvadsoaa8a8j9i79w29nz8gactc9mlbpda8b8uj9bl7ts7n402l16g1kz5c41ih' +
  '2zw4xr0h40yq3anaasjc6is7hzmg659x2fplfc2ffmfsbf5zey6eouebie8ae5le64e5cdtpdnyddtdhnd0rcwvcu99bu9a48jt8xo8pl7hwbuy8o7aqz99w' +
  '7w48d76ve6oq00003b3c70001e834n04c0u82jl5kmgczft0f0gd6y56wcqfccvcggct4c6sbyzbpobccb94b6eb6xb65auiaosaemaiga1l9xp9v34lo4jy' +
  '3tu4rg4zw3ls8vs5347rs6144cy4st3fu4vg0ar4hr14s2jr4a714u1xh4428klhrhh7igeyelh86ve4xdrdduye7ndlbddid46cqucnmckwclfcknc90c3a' +
  'bt5bwybg3bc7b9l7ln7jx6tt78972c5sbaaa72096a7oo6a96r759p5711c700712x1q219o1pv2n77zsfy1fe2elhcs07m2cbgbxxc1hce6brubk1bapaxd' +
  'au5argarzar6afka9t9zoa3i9mm9iq9g470t6z468d6h368j53l8gt6067ct61o52k5v440g2cx2f71wy12m4yo3gw3d3bt8guagabfhqdojbfid8acx1czu' +
  'cv7ctucrhcmrcjpcigcfrcgacfhc3vby4bnzbrtbaxb71b4fau9ask9uk9um9k58nea548is91588281797j7gp1mu00b1wf0wy0br1eua3gj4bikchrsfya' +
  '9pqfhqf47f7sfkgey4eqbeh0e3oe0gdxqdy9dxhdludg3d5yd9scswcp1cmf94i92s8ch8qc8i97akbn38gvaj49227ol85u6nl4q30nj2bc0n518rbgpjqy' +
  'j6zieegl7b2zg4zftpfwifrvfqifo5fgzf3nf0fexpey8exgelteg3e5xe9rdswdp0dmeahrag19pqa3l9vi8ntcn39u4bj3afb91u9j380u4n54981yx1pb' +
  'd75ik5i06h7lfeectfey6emwepqel2ejpehcecme9ke9yejbem0el8e9le3vdtpdxjdgodcsda6c87c6hbeebhgb89a7tcavajab6vach9v4aut92i3zx0ag' +
  '2nla6jj7xinyhvdg1w9stflcf7tfbefo2f1qetxekle79e41e1ce1ve13dpgdjpd9kddecwicsmcq197l95v8fk8tf8lc7dnbqp8jyamq95n7rv88y6r56kh' +
  '0e5az6k0kjglio0gujalggdzg0gg40ggpfudfmkfd8ezwewoetzeuietpei3ecce27e61dp5dl9dina089yi9879m29dz86acjc9clbfd9ya8ki91l7js5tl' +
  'd10kxvkdwjlchs4cnahbwh0mh3ggysgxggv3gqcgnagnpglqgmaglhg9ug44ftzfxsfgxfd1fafc22c0cba1bnwbfta84eb4befd74bzlam5b3e9l564g000' +
  '1151e626v00040k4g24pf4jl4tr52459o5in5ya6cv6sb6ts6w97bu79w7a27hv7tv8010cc0y71gk3863ir3517yp3z77mj5lr3sd3y23qf8cp0000jn1cd' +
  'fu03623lk3ux3p33z947m4f64o553s5id5xs5za61q6hc6fe6fj6nc6zd75jf8sf72d09ct1c9ich0747al17hp8lybd5c5mci7aoi0000sefa12m331l3ay' +
  '3543fa3nn3v64464jt4yd5dt5fb5hr5xd5vf5vk63d6fe6lkeosen3cgac92bpjbx16k7a126xp81zat6blnby8a4j000ehh1ti2912ie2ck2mq2v332m3bm' +
  '3r945t4l94mr4p754s52v5305at5mu5t0dw8dujbnqbghawyb4g5rn98i65579fa0mat2b5o9bzcnz0040fi0ow0lb0t811l1951i41xr2cc2rs2t92vp3bb' +
  '39d39i3hb3tc3zic2rc119u89n093h9az3y67f04bo5fy8748zl9c67ihc7gbtwbxhca5bntbg0b6patdaq5anfanyan6abja5t9vn9zh9im9eq9c40000kh' +
  '12u2ug3512rb8ct3lh78t5823en3kd3cp7yz00008d0h60co0l10sl11k1h71vs2b82cp2f62ur2st2sz30s3ct3izbm7bkh9do96g8mx8uf3hm6yh3v44ze' +
  '7qk8j18vn71x0000fc00007i0f10o113o1i81xo1z621m2h82fa2ff2n82z935fb8nb6y9058sx89e8gv3426kx3hk4lu7d185i8i36qd0iz02q0b30im0rm' +
  '1791lt21922r2572kt2iv2j02qt32u390bc8baj93q8wi8cy8kg37n6oi3l54pf7gm8928lo6ta0l60s50zp18c1nz22j2hz2jh2lx31j2zl2zq37j3jk3pq' +
  'boxbn79ge9968pn8x53od71741u5247ta8lr8yd6rc00007k0hy0xl1c61rm1t31vk2b529729d2h62t62zcb2lb0v8u28mu83b8at2y06ev3bi4fs76y7zf' +
  '8c16n20000a50ps14d1jt1la1nr23c21e21k29d2ld2rjausat28m98f17vi8302q767233p47z6z57rm8486ju0000f10tl1911aj1cz1sl1qn1qs1yl2am' +
  '2gsalgajr8cy85p7m67to2ff5xq2ud3yn6pu7ia7uw6ep0000d30sj0u00wh1cb1ae1aj1ic1ud20ja84a6f7zm7sd78u7gc1z65ke2gz3la6ci74y7hk6aw' +
  '0000em0g40ik0z60x80xd1561h71nfa4wa377we7p575m7d41m25h62dl3hy69a71q7ec6b600001h03y0nu0o40mg0tw16m1d9a27a0h7to7mg72x7af1bi' +
  '5eg2al3f466k6z17bm6ea00002u0mi0ms0le0sk1601dpa2qa107u77mz73g7ay1bm5ez2b33fm6736zk7c56i50000jg0jp0ic0pi1531csa1xa087tf7m7' +
  '72n7a51ap5e72a73es66b6yr7bd6ir00002r06t0an0sn10c9qa9ol7hs7ak6r16yi0y952k1xy32x5uo6n56zq6ck00005t03m0mw0ul9kk9iu7c174t6la' +
  '6ss0sh4wu1s72x65ox6he6u067p0440000i80oh9af98p71w6uo6b56in0n34mp1id2n55es6796jv5up04l0h80ok9e89cj75q6yi6ez6mh0mg4qi1m22qx' +
  '5im6b36no5zl00006u8xd8vn6ou6hm5y365l04q49n14n29u51q5u766t5mz0248th8rs6kz6dq5u761p00045r10p25x4xv5qb62x5jf8qv8p66id6b55rl' +
  '5z30004350y323b4v95np60b5gt0000hm2982jt2637rk3086nk4mt2te2z42rh7dq0fn27i2i324d7pu2yj6lv4l42rp2xe2pr7c10000ap0rt5j10r74f2' +
  '2e713k0u61e25kr0000p05bt0ix47u26z1080oe1iw5ei0gy4sa0003oa1nf0l20821be4uz4zs0gu3vs1v007b08608n4wf33u0001403vx4oe5104hi1zu' +
  '0000a806o1ar3jj0002ry3kf3x03hf0vi1jl22t2yu09u0l23hh10n4nu3vh';
const SEA_DIST_INDEX = {};
SEA_DIST_IDS.forEach((id, i) => { SEA_DIST_INDEX[id] = i; });
function seaDistanceKm(a, b) {
  if (a === b) return 0;
  let i = SEA_DIST_INDEX[a], j = SEA_DIST_INDEX[b];
  if (i === undefined || j === undefined) return null;
  if (i > j) { const t = i; i = j; j = t; }
  const n = SEA_DIST_IDS.length;
  const idx = i * n - i * (i + 1) / 2 + (j - i - 1);
  const s = SEA_DIST_PACKED.substr(idx * 3, 3);
  if (s === 'zzz') return null;
  return parseInt(s, 36);
}

// 主要産業（暫定のたたき台。181カ国・地域。海路800km超の遠征のときだけ入力する）
const INDUSTRIES = {
  agri: { name: '農業', keys: ["nougyou"] },
  aircraft: { name: '航空機', keys: ["koukuuki"] },
  aluminum: { name: 'アルミニウム', keys: ["aruminiumu"] },
  auto: { name: '自動車', keys: ["jidousha"] },
  banana: { name: 'バナナ', keys: ["banana"] },
  bauxite: { name: 'ボーキサイト', keys: ["bo-kisaito"] },
  cacao: { name: 'カカオ', keys: ["kakao"] },
  cashew: { name: 'カシューナッツ', keys: ["kashu-nattsu"] },
  casino: { name: 'カジノ', keys: ["kajino"] },
  cloves: { name: 'クローブ', keys: ["kuro-bu"] },
  coal: { name: '石炭', keys: ["sekitan"] },
  coffee: { name: 'コーヒー', keys: ["ko-hi-"] },
  copper: { name: '銅', keys: ["dou"] },
  cotton: { name: '綿花', keys: ["menka"] },
  crab: { name: 'カニ', keys: ["kani"] },
  dairy: { name: '酪農', keys: ["rakunou"] },
  diamond: { name: 'ダイヤモンド', keys: ["daiyamondo"] },
  electronics: { name: '電子部品', keys: ["denshibuhin"] },
  fashion: { name: 'ファッション', keys: ["fasshon"] },
  // 金融は「きんゆう」（ん＋ゆ）。kinyuu と書くとスマホ版のかな変換が
  // 「きにゅう」になるため、んを明示した kinnyuu を正表記にする
  // （判定側は n／nn 両対応なので kinyuu・kinyu-u 等も従来どおり通る）。
  finance: { name: '金融', keys: ["kinnyuu"] },
  fishery: { name: '漁業', keys: ["gyogyou"] },
  flowers: { name: '花卉', keys: ["kaki"] },
  forestry: { name: '林業', keys: ["ringyou"] },
  furniture: { name: '家具', keys: ["kagu"] },
  gas: { name: '天然ガス', keys: ["tennengasu"] },
  gold: { name: '金鉱', keys: ["kinkou"] },
  gum: { name: 'アラビアガム', keys: ["arabiagamu"] },
  herbs: { name: '薬草', keys: ["yakusou"] },
  hydro: { name: '水力発電', keys: ["suiryokuhatsuden"] },
  lithium: { name: 'リチウム', keys: ["richiumu"] },
  livestock: { name: '畜産', keys: ["chikusan"] },
  machinery: { name: '機械', keys: ["kikai"] },
  mining: { name: '鉱業', keys: ["kougyou"] },
  oil: { name: '石油', keys: ["sekiyu"] },
  olive: { name: 'オリーブ', keys: ["ori-bu"] },
  palm: { name: 'パーム油', keys: ["pa-muyu"] },
  peanuts: { name: 'ピーナッツ', keys: ["pi-nattsu"] },
  pharma: { name: '製薬', keys: ["seiyaku"] },
  phosphate: { name: 'リン鉱石', keys: ["rinkouseki"] },
  ports: { name: '港湾', keys: ["kouwan"] },
  research: { name: '南極観測', keys: ["nankyokukansoku"] },
  rubber: { name: 'ゴム', keys: ["gomu"] },
  semi: { name: '半導体', keys: ["handoutai"] },
  shipping: { name: '海運', keys: ["kaiun"] },
  software: { name: 'ソフトウェア', keys: ["sofutowea"] },
  soy: { name: '大豆', keys: ["daizu"] },
  steel: { name: '鉄鋼', keys: ["tekkou"] },
  sugar: { name: '砂糖', keys: ["satou"] },
  tea: { name: '紅茶', keys: ["koucha"] },
  textile: { name: '繊維', keys: ["sen-i"] },
  timber: { name: '木材', keys: ["mokuzai"] },
  tobacco: { name: 'タバコ', keys: ["tabako"] },
  tourism: { name: '観光', keys: ["kankou"] },
  uranium: { name: 'ウラン', keys: ["uran"] },
  vanilla: { name: 'バニラ', keys: ["banira"] },
  watch: { name: '時計', keys: ["tokei"] },
  wheatind: { name: '小麦', keys: ["komugi"] },
  wine: { name: 'ワイン', keys: ["wain"] },
};
const INDUSTRY_OF = {
  USA:'software', Canada:'oil', Greenland:'fishery', Mexico:'auto', Cuba:'sugar', Panama:'shipping',
  Colombia:'coffee', Venezuela:'oil', Guyana:'oil', Suriname:'gold', Ecuador:'banana', Peru:'copper',
  Brazil:'soy', Bolivia:'lithium', Paraguay:'soy', Chile:'copper', Argentina:'soy', Uruguay:'livestock',
  Iceland:'fishery', UK:'finance', Ireland:'pharma', Norway:'oil', Sweden:'machinery', Finland:'forestry',
  Denmark:'pharma', Portugal:'wine', Spain:'tourism', Andorra:'tourism', France:'aircraft', Monaco:'casino',
  Belgium:'diamond', Netherlands:'flowers', Luxembourg:'finance', Germany:'auto', Switzerland:'watch', Liechtenstein:'finance',
  Austria:'machinery', Italy:'fashion', SanMarino:'tourism', Vatican:'tourism', Malta:'tourism', Poland:'auto',
  Czechia:'auto', Slovakia:'auto', Hungary:'auto', Slovenia:'pharma', Croatia:'tourism', Bosnia:'steel',
  Serbia:'copper', Kosovo:'mining', Montenegro:'tourism', Albania:'tourism', NorthMacedonia:'textile', Greece:'shipping',
  Romania:'auto', Bulgaria:'agri', Moldova:'wine', Ukraine:'wheatind', Belarus:'machinery', Estonia:'software',
  Latvia:'timber', Lithuania:'furniture', Cyprus:'tourism', Russia:'gas', Siberia:'gas', Primorsky:'fishery', Karafuto:'fishery',
  Kamchatka:'crab', Turkey:'textile', Georgia:'wine', Armenia:'copper', Azerbaijan:'oil', Syria:'olive',
  Lebanon:'tourism', Israel:'semi', Jordan:'phosphate', Iraq:'oil', Iran:'oil', SaudiArabia:'oil',
  Yemen:'coffee', Oman:'oil', UAE:'oil', Qatar:'gas', Bahrain:'aluminum', Kuwait:'oil',
  Kazakhstan:'uranium', Uzbekistan:'cotton', Turkmenistan:'gas', Kyrgyzstan:'gold', Tajikistan:'aluminum', Afghanistan:'herbs',
  Pakistan:'textile', India:'software', Nepal:'tourism', Bhutan:'hydro', Bangladesh:'textile', SriLanka:'tea',
  Maldives:'tourism', Mongolia:'copper', China:'steel', ChinaNortheast:'auto', Tibet:'livestock', Xinjiang:'cotton', NorthKorea:'coal', SouthKorea:'semi', Japan:'auto',
  Taiwan:'semi', Vietnam:'electronics', Laos:'hydro', Cambodia:'textile', Thailand:'auto', Myanmar:'gas',
  Malaysia:'palm', Singapore:'finance', Brunei:'oil', Philippines:'electronics', Indonesia:'palm', TimorLeste:'coffee',
  Australia:'mining', NewZealand:'dairy', PapuaNewGuinea:'gas', SolomonIslands:'timber', Fiji:'sugar', Palau:'tourism',
  Micronesia:'fishery', MarshallIslands:'fishery', Egypt:'tourism', Libya:'oil', Tunisia:'olive', Algeria:'gas',
  Morocco:'phosphate', Sudan:'gum', Mauritania:'mining', Mali:'gold', Niger:'uranium', Chad:'oil',
  Senegal:'fishery', Gambia:'peanuts', CapeVerde:'tourism', GuineaBissau:'cashew', Guinea:'bauxite', SierraLeone:'diamond',
  Liberia:'rubber', IvoryCoast:'cacao', BurkinaFaso:'gold', Ghana:'gold', Togo:'phosphate', Benin:'cotton',
  Nigeria:'oil', Cameroon:'cacao', CentralAfricanRepublic:'diamond', EquatorialGuinea:'oil', SaoTomeAndPrincipe:'cacao', Gabon:'oil',
  Congo:'oil', DRC:'copper', Eritrea:'mining', Djibouti:'ports', Ethiopia:'coffee', Somalia:'livestock',
  SouthSudan:'oil', Uganda:'coffee', Kenya:'tea', Rwanda:'coffee', Burundi:'coffee', Tanzania:'gold',
  Seychelles:'tourism', Angola:'oil', Zambia:'copper', Malawi:'tobacco', Mozambique:'aluminum', Namibia:'diamond',
  Botswana:'diamond', Zimbabwe:'tobacco', SouthAfrica:'mining', Lesotho:'diamond', Eswatini:'sugar', Madagascar:'vanilla',
  Comoros:'cloves', Mauritius:'tourism', Antarctica:'research',
};
const MAX_PLAYERS = 10;
const MAX_PER_FACTION = 5;
const START_COUNTRIES = {
  sea: ['Japan', 'USA', 'UK', 'India', 'Australia'],
  land: ['Russia', 'China', 'Germany', 'Kazakhstan', 'Ukraine'],
};
// リムランド59カ国・地域（2026-12-29地政学モード刷新）。二層化と★ポイント+20は廃止し、
// 全リムランドの価値は純粋な国のGP合計。地図の★は全リムランド共通の印（A案）。
// リビア・アルジェリア・スーダン・モロッコは除外。中国は非リムランド（開始国）。
// 沿海州・中国東北を含む。リムランドは両陣営とも国名＋首都入力
// （樺太・カムチャッカ・沿海州は首都なしのため国名のみ）、再奪取は主食追加。
const ALL_RIMLAND = ['UK','Denmark','Spain','Italy','Turkey','Egypt','SaudiArabia','Yemen','Iran','India','Singapore','Vietnam','Philippines','Taiwan','SouthKorea','Japan','Panama','Indonesia','Karafuto','Kamchatka','France','Malaysia','Greece','Pakistan','Oman','Romania','Thailand','Israel','Myanmar','Iraq','Tunisia','Bulgaria','Syria','Lebanon','Cyprus','UAE','Kuwait','Qatar','Bahrain','Eritrea','Djibouti','Somalia','Bangladesh','SriLanka','Cambodia','NorthKorea','Portugal','Netherlands','Belgium','Norway','Sweden','Finland','Slovenia','Croatia','Bosnia','Montenegro','Albania','Primorsky','ChinaNortheast'];
function isRimland(id) { return ALL_RIMLAND.includes(id); }
function rimlandValue(id) { return countryValue(id); }
// チョークポイントリムランド（主要海峡・運河ごとに代表国1つ）
const CHOKEPOINTS = {
  Singapore: 'マラッカ海峡', Egypt: 'スエズ運河', Panama: 'パナマ運河',
  Spain: 'ジブラルタル海峡', Turkey: 'ボスポラス海峡', Yemen: 'バブ・エル・マンデブ海峡',
  Iran: 'ホルムズ海峡', Denmark: 'デンマーク海峡', UK: '英仏海峡',
  Indonesia: 'スンダ海峡',
};
// ハートランド全土／リムランド全土（チュートリアルの領域説明表示用。勝利判定には使わない）
const HEARTLAND_FULL = ['Germany','Poland','Czechia','Slovakia','Hungary','Austria','Liechtenstein','Switzerland','Serbia','Kosovo','NorthMacedonia','Moldova','Ukraine','Belarus','Lithuania','Latvia','Estonia','Russia','Siberia','Georgia','Armenia','Azerbaijan','Kazakhstan','Uzbekistan','Turkmenistan','Kyrgyzstan','Tajikistan','Afghanistan','Mongolia','China','Tibet','Xinjiang','Nepal','Bhutan','Laos'];
const RIMLAND_FULL = [...ALL_RIMLAND];
const CPU_SPEEDS = { weak: 50 / 60, normal: 2.2, strong: 3.5 }; // 文字/秒（弱50／普通132／強210打/分）
// 勢力色系統: 色相環の類似色で各勢力5色（シーパワー青〜空色〜水色、
// ランドパワー桃色〜赤〜橙）。緑は陣営が分かりにくいので使わない。
// 個人の区別は色＋模様（1人目無地、2人目斜線、3人目点、4人目格子、5人目横線）。
const FACTION_COLORS = {
  sea: ['#2450d8', '#2d9cdb', '#2fc7e8', '#16337a', '#93d5f5'],
  land: ['#e02626', '#f0569b', '#f58220', '#a4133c', '#f7a8c4'],
};
function factionColor(faction, indexInFaction) {
  const list = FACTION_COLORS[faction];
  return list[Math.min(indexInFaction, list.length - 1)];
}
// 通常モード（個人戦）は陣営色で表示しない。プレイヤーごとの色分けだけを
// 維持し、陣営（ランドパワー赤／シーパワー青）とは無関係な10色を
// プレイヤー順に割り当てる。模様もプレイヤー順で回す。
const PLAYER_COLORS = ['#2450d8', '#e02626', '#f58220', '#8e44ad', '#16a085',
  '#b7950b', '#2d9cdb', '#f0569b', '#6c3483', '#1e8449'];
function playerColor(mode, faction, indexInFaction, playerIndex) {
  if (mode === 'beginner') return PLAYER_COLORS[playerIndex % PLAYER_COLORS.length];
  return factionColor(faction, indexInFaction);
}
function playerPattern(mode, indexInFaction, playerIndex) {
  return mode === 'beginner' ? playerIndex % 5 : indexInFaction;
}
// 模様は同勢力内の順番（0〜4）で決まる。薄い色（5人目）は濃い線、それ以外は白半透明。
function patternIdFor(player) {
  if (!player || !player.pattern) return null;
  const tone = player.pattern >= 4 ? 'dark' : 'light';
  return `wtw-pat-${tone}-${player.pattern}`;
}
function patternClassFor(player) {
  return player && player.pattern ? ' pat-' + player.pattern : '';
}
// SVG模様定義（地図・結果画像で共通）
function svgPatternDefs() {
  const line = (tone, inner) =>
    `<pattern id="wtw-pat-${tone}-1" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">${inner.rect}</pattern>` +
    `<pattern id="wtw-pat-${tone}-2" width="8" height="8" patternUnits="userSpaceOnUse">${inner.dot}</pattern>` +
    `<pattern id="wtw-pat-${tone}-3" width="8" height="8" patternUnits="userSpaceOnUse">${inner.grid}</pattern>` +
    `<pattern id="wtw-pat-${tone}-4" width="8" height="8" patternUnits="userSpaceOnUse">${inner.hline}</pattern>`;
  const mk = col => ({
    rect: `<rect x="0" y="0" width="2" height="8" fill="${col}"/>`,
    dot: `<circle cx="2" cy="2" r="1.5" fill="${col}"/><circle cx="6" cy="6" r="1.5" fill="${col}"/>`,
    grid: `<path d="M0 0H8M0 0V8" stroke="${col}" stroke-width="1.6" fill="none"/>`,
    hline: `<rect x="0" y="0" width="8" height="2" fill="${col}"/>`,
  });
  return '<defs>' + line('light', mk('rgba(255,255,255,0.55)')) +
    line('dark', mk('rgba(0,0,0,0.45)')) + '</defs>';
}
// 中立国の色。海と通常の中立陸は従来どおり、中立リムランドだけ明度+20。
const NEUTRAL_FILL = '#95a5a6';
const NEUTRAL_KEY_FILL = '#ccd4d5'; // リムランド（最も明るい）
const NEUTRAL_RIMLAND_FILL = '#ccd4d5'; // リムランド（一色に統一）
function neutralFill(country) {
  if (ALL_RIMLAND.includes(country.id)) return NEUTRAL_KEY_FILL;
  return NEUTRAL_FILL;
}

const byId = {};
COUNTRY_DATA.forEach(c => { byId[c.id] = c; });
const shortest = keys => Math.min(...keys.map(k => k.length));
// モード表示名（内部IDは互換性のため beginner / geopolitics のまま。2026-12-29再定義）
function modeLabel(mode, collectionMatch) { return collectionMatch ? '通常モード（コレクション戦）' : mode === 'beginner' ? '通常モード（個人戦）' : '地政学モード（チーム戦）'; }
function modeShortLabel(mode) { return mode === 'beginner' ? '通常モード' : '地政学モード'; }
function isNormalMode(stateOrMode) { return (typeof stateOrMode === 'string' ? stateOrMode : stateOrMode && stateOrMode.mode) === 'beginner'; }
// 国の価値の表示名: 通常モードは「国力」、地政学モードは「GP」
function valueLabel(mode) { return mode === 'beginner' ? '国力' : 'GP'; }
function deltaValueText(mode, v) { return mode === 'beginner' ? ((v > 0 ? '+' : '') + v) : deltaGpText(v); }
function needsCapital(country, faction) {
  // 首都なし扱いの地域（樺太・カムチャッカ・沿海州）はリムランドでも両陣営とも国名のみ
  // （リムランドの首都必須ルールより優先。奪還時は主食が付く）。
  if (country.noCapital) return false;
  // リムランドは、シーパワーもランドパワーの妨害を受けるため首都入力が必要。
  // リムランド以外の沿岸国は従来どおりシーパワー国名のみ。
  if (isRimland(country.id)) return true;
  return faction === 'sea' ? country.type === 'land' : country.type === 'coast';
}
// 制圧に必要な入力フェーズ列を返す
function phasesFor(country, faction, ownerId, playerId, opts) {
  const phases = [{ kind: 'name', label: '国名', jp: country.name, keys: country.keys }];
  // コレクション戦（collectionFull）は地形・所有状況によらず
  // 国名→首都（首都なし地域は省略）→主食→主要産業の全フェーズ。
  if (opts && opts.collectionFull) {
    if (!country.noCapital) {
      phases.push({ kind: 'capital', label: '首都', jp: country.capitalName, keys: country.capitalKeys });
    }
    const st = STAPLES[STAPLE_OF[country.id]];
    phases.push({ kind: 'staple', label: '主食', jp: st.name, keys: st.keys });
    const ind = INDUSTRIES[INDUSTRY_OF[country.id]];
    phases.push({ kind: 'industry', label: '主要産業', jp: ind.name, keys: ind.keys });
    return phases;
  }
  if (needsCapital(country, faction)) {
    phases.push({ kind: 'capital', label: '首都', jp: country.capitalName, keys: country.capitalKeys });
  }
  if (ownerId !== null && ownerId !== undefined && ownerId !== playerId) {
    const st = STAPLES[STAPLE_OF[country.id]];
    phases.push({ kind: 'staple', label: '主食', jp: st.name, keys: st.keys });
  }
  // 海路800km超の長距離遠征のときだけ主要産業も入力する
  if (opts && opts.expedition) {
    const ind = INDUSTRIES[INDUSTRY_OF[country.id]];
    phases.push({ kind: 'industry', label: '主要産業', jp: ind.name, keys: ind.keys });
  }
  return phases;
}
function costFor(country, faction, ownerId, playerId, opts) {
  return phasesFor(country, faction, ownerId, playerId, opts).reduce((s, p) => s + shortest(p.keys), 0);
}
function costBreakdown(country, faction, ownerId, playerId, opts) {
  const parts = ['国名'];
  if (opts && opts.collectionFull) {
    if (!country.noCapital) parts.push('首都');
    parts.push('主食', '主要産業');
    return parts.join('＋');
  }
  if (needsCapital(country, faction)) parts.push('首都');
  if (ownerId !== null && ownerId !== undefined && ownerId !== playerId) parts.push('主食');
  if (opts && opts.expedition) parts.push('主要産業');
  return parts.join('＋');
}
// GP＝地政学視点の国力（GDP＋位置、等バランス。2026-12-29 v5再計算（東アジア分割・隣接数更新）。
// 定義表記は2026-12-27に「地政学視点の国力」で統一）
// GP = 0.5×GDPスコア（100点満点） + 0.5×位置スコア（100点満点）。
// 位置スコアは陸の媒介中心性20点＋海上中心性20点＋隣接国の数20点＋
// チョークポイント40点（各トップ国を満点に規格化。チョークは閉鎖時の
// 増加距離×通行荷物金額の最大国イエメンを40点とし、×2は廃止）。リムランド点は循環になるためなし。
// 検討資料 WTW-gp-recalculation-v4-study.md / WTW-chokepoint-cargo-value-study.md、
// データ WTW-country-values-v5.csv（整数GP。リムランド59カ国・地域の純GP合計2521）。
// COUNTRY_DATA の順に、整数化したGPを2桁ずつ詰めたもの。
const COUNTRY_VALUE_PACKED = '68472144464150382416314555312643412831623548493647367616622041492958451946641201265039374133362938222632284846392243312729303157483527276529283630294231406358594337332631443633272631476225153436182465453041244657434929264340504920516013504033181813140575422746474230353333361421183418213731372230443627251431294125253831313441231643213835213529273149131728182201';
const COUNTRY_VALUE = {};
const COUNTRY_VALUE_RANK = {};
COUNTRY_DATA.forEach((c, i) => {
  COUNTRY_VALUE[c.id] = parseInt(COUNTRY_VALUE_PACKED.slice(i * 2, i * 2 + 2), 10);
});
[...COUNTRY_DATA].sort((a, b) => COUNTRY_VALUE[b.id] - COUNTRY_VALUE[a.id])
  .forEach((c, i) => { COUNTRY_VALUE_RANK[c.id] = i + 1; });
function countryValue(id) { return COUNTRY_VALUE[id] ?? 0; }
function countryValueRank(id) { return COUNTRY_VALUE_RANK[id] ?? COUNTRY_DATA.length; }
function playerGp(state, player) {
  return territoryOf(state, player.id).reduce((sum, id) => sum + countryValue(id), 0);
}
function factionGp(state, faction) {
  return factionPlayers(state, faction).reduce((sum, p) => sum + playerGp(state, p), 0);
}
// リムランド59カ国・地域の合計GP（2521）と、陣営のシェア（地政学モードの勝利条件）
const KEY_TOTAL_GP = ALL_RIMLAND.reduce((sum, id) => sum + rimlandValue(id), 0); // 2521
function factionKeyGp(state, faction) {
  const ids = new Set(factionPlayers(state, faction).map(p => p.id));
  return ALL_RIMLAND.filter(id => ids.has(state.owner[id]))
    .reduce((sum, id) => sum + rimlandValue(id), 0);
}
function keyGpShare(state, faction) {
  return KEY_TOTAL_GP ? factionKeyGp(state, faction) / KEY_TOTAL_GP : 0;
}
function keySharePctText(state, faction) {
  return Math.round(keyGpShare(state, faction) * 100) + '%';
}
// 個人成績ΔGP: 現在の個人GP合計 − 開始国のGP。国を取れば増え、取られれば減る。
function playerDeltaGp(state, player) {
  return playerGp(state, player) - (player.startCountry ? countryValue(player.startCountry) : 0);
}
// リムランド獲得GP: 終了時点で保有するリムランド59カ国・地域のGP合計。
// 開始国がリムランドの場合は開始時点で保有している分も含む（陣営シェア・
// 定期試合ランキングと同じ数え方）。全ての成績順はこれで統一する。
function playerRimlandGp(state, player) {
  return ALL_RIMLAND.filter(id => state.owner[id] === player.id)
    .reduce((sum, id) => sum + rimlandValue(id), 0);
}
// 成績順: 地政学モードはリムランド獲得GP降順（同値はΔGP降順、次に個人GP合計降順）。
// 通常モードは勝利条件に合わせて獲得GP（個人GP合計）降順（同値はΔGP降順、
// 次にリムランド獲得GP降順）。
function sortedResultPlayers(state) {
  if (state.mode === 'beginner') {
    return [...state.players].sort((a, b) =>
      playerGp(state, b) - playerGp(state, a) ||
      playerDeltaGp(state, b) - playerDeltaGp(state, a) ||
      playerRimlandGp(state, b) - playerRimlandGp(state, a));
  }
  return [...state.players].sort((a, b) =>
    playerRimlandGp(state, b) - playerRimlandGp(state, a) ||
    playerDeltaGp(state, b) - playerDeltaGp(state, a) ||
    playerGp(state, b) - playerGp(state, a));
}
function resultOrderLabel(state) {
  return state.mode === 'beginner' ? '国力順' : 'リムランド獲得GP順';
}
// 通常モードの1位: 個人GP（保有国GP合計）最大の人。同GPは同順位で複数返す。
function beginnerTopPlayers(state) {
  const max = Math.max(0, ...state.players.map(pl => playerGp(state, pl)));
  return state.players.filter(pl => playerGp(state, pl) === max);
}
// 通常モードの各国GP積み上げ棒グラフ1行（陣営バーの代わり）。
// 全181カ国・地域のGP合計を100%とし、現状の各国GPを左から
// 大きい順に積み上げる。未所有国は国ごとに、白=リムランド、
// 灰色=非リムランド（所有者なしの「取られた国」は濃い灰色）。
// 各プレイヤーは所有国ごとの別区間にせず、獲得した国のGPを足した
// 合計GPの1区間を、その合計GPの順位位置へ入れる。同GPでは
// 国の区間を先にし、プレイヤー同士は成績順に並べる。
// チュートリアルでも対戦（CPU・オンライン・定期試合）でも同じ形を使い、
// 対戦では各プレイヤーの色・模様、自国区間は黄色枠で示す。
// チュートリアルは登場者が「あなた」だけなので青い1区間になり、
// 黄色枠は付けない（CSSの tutorial-country-bar 側で上書き）。
function countryStackBarItems(state) {
  const total = COUNTRY_DATA.reduce((sum, c) => sum + countryValue(c.id), 0);
  const players = state.players || [];
  const playerIds = new Set(players.map(pl => pl.id));
  const playerOrder = new Map(sortedResultPlayers(state)
    .map((pl, i) => [pl.id, i]));
  const ownedByPlayer = new Map(players.map(pl => [pl.id, []]));
  const items = [];
  COUNTRY_DATA.forEach((c, countryIndex) => {
    const ownerId = state.owner[c.id];
    if (playerIds.has(ownerId)) {
      ownedByPlayer.get(ownerId).push(c);
    } else {
      items.push({
        gp: countryValue(c.id), country: c, countryIndex,
        taken: ownerId === -1, rimland: isRimland(c.id),
      });
    }
  });
  players.forEach(pl => {
    const owned = ownedByPlayer.get(pl.id)
      .sort((a, b) => countryValue(b.id) - countryValue(a.id));
    items.push({
      gp: owned.reduce((sum, c) => sum + countryValue(c.id), 0),
      player: pl, owned,
    });
  });
  items.sort((a, b) => b.gp - a.gp ||
    (a.player ? 1 : 0) - (b.player ? 1 : 0) ||
    (a.player
      ? (playerOrder.get(a.player.id) ?? 0) -
        (playerOrder.get(b.player.id) ?? 0)
      : a.countryIndex - b.countryIndex));
  items.forEach((item, index) => {
    item.index = index;
    item.rank = 1 + items.filter(other => other.gp > item.gp).length;
  });
  return { total, items };
}
function countryStackBarHtml(state, extraClass, tutorial) {
  const { total, items } = countryStackBarItems(state);
  const segs = items.map(item => {
    if (item.player) {
      const pl = item.player;
      const detail = item.owned
        .map(c => `${c.name}${countryValue(c.id)}`).join('＋');
      const name = tutorial && pl.id === state.myId
        ? 'あなた' : displayName(pl);
      return `<div class="gp-onerow-seg country-stack-player${patternClassFor(pl)}${pl.id === state.myId ? ' mine' : ''}" ` +
        `data-player-id="${pl.id}" data-owned-ids="${item.owned.map(c => c.id).join(',')}" ` +
        `data-gp="${item.gp}" data-rank="${item.rank}" data-index="${item.index}" ` +
        `title="${escHtml(name)} 国力${item.gp}（${item.rank}位${detail ? '、' + escHtml(detail) : ''}）" ` +
        `style="flex:${item.gp} 1 0%;background-color:${pl.color}"></div>`;
    }
    const c = item.country;
    const color = item.taken ? '#566573'
      : item.rimland ? '#f4f6f7' : '#95a5a6';
    const cls = item.taken ? ' country-taken'
      : item.rimland ? ' country-rimland' : ' country-nonrimland';
    return `<div class="gp-onerow-seg${cls}" data-country-id="${c.id}" data-gp="${item.gp}" ` +
      `data-rank="${item.rank}" data-index="${item.index}" ` +
      `title="${escHtml(c.name)} 国力${item.gp}" ` +
      `style="flex:${item.gp} 1 0%;background-color:${color}"></div>`;
  }).join('');
  const mine = items.find(item => item.player && item.player.id === state.myId);
  const ariaLabel = tutorial && mine
    ? `現状の各国GPを大きい順に積み上げた棒グラフ（あなたの区間は所有国GP合計${mine.gp}で${mine.rank}位の位置、全体合計${total}を100%）`
    : `現状の各国GPを大きい順に積み上げた棒グラフ（各プレイヤーは所有国GP合計の順位位置、全体合計${total}を100%）`;
  return `<div class="gp-onerow country-stack-bar${tutorial ? ' tutorial-country-bar' : ''}${extraClass ? ' ' + extraClass : ''}" role="img" ` +
    `aria-label="${ariaLabel}">${segs}</div>`;
}
function beginnerBarHtml(state, extraClass) {
  return countryStackBarHtml(state, extraClass, false);
}
function tutorialCountryBarHtml(state, extraClass) {
  return countryStackBarHtml(state, extraClass, true);
}
function factionDeltaGp(state, faction) {
  return factionPlayers(state, faction).reduce((sum, p) => sum + playerDeltaGp(state, p), 0);
}
function deltaGpText(v) { return 'ΔGP' + (v > 0 ? '+' : '') + v; }
function starsText(count) { return count > 0 ? '★' + count : ''; }
function shadeHex(hex, factor) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = v => Math.max(0, Math.min(255, Math.round(v * factor)));
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255);
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}
// 候補の重み: 地政学スコアが高いほど出やすいが、スコアの低い国も除外しない。
// スコア0で0.3、50で1.3、75（最大）で2.55。
function countryValueWeight(id) {
  const v = countryValue(id);
  return 0.3 + (v / 50) * (v / 50);
}
// 重み付き抽選（list の各要素から id を取り出す関数 getId、重み関数 getWeight）
function weightedPick(list, rng, getId, getWeight) {
  if (!list.length) return null;
  let total = 0;
  const weights = list.map(item => {
    const w = getWeight ? getWeight(item) : countryValueWeight(getId(item));
    total += w;
    return w;
  });
  let r = rng() * total;
  for (let i = 0; i < list.length; i++) {
    r -= weights[i];
    if (r < 0) return list[i];
  }
  return list[list.length - 1];
}
// 母国保護（2026-12-29）: 序盤で滅亡して暇になる人を減らすため、
// 3分戦・10分戦では開始から60秒未満の間、保有国が母国だけの
// プレイヤーの母国を攻撃できない。母国を含め合計2カ国以上に
// なれば保護は切れ、60秒未満に再び母国だけへ戻れば保護も戻る。
// 1分戦は保護なし。母国以外の保有国は最初から攻撃できる。
const HOMELAND_PROTECTION_SEC = 60;
function matchElapsedSec(state) {
  if (!state) return 0;
  if (Number.isFinite(state.elapsedSec)) return Math.max(0, state.elapsedSec);
  const durationSec = Number(state.durationMin) * 60;
  if (!Number.isFinite(durationSec) || !Number.isFinite(state.timeLeft)) return 0;
  return Math.max(0, durationSec - Math.max(0, state.timeLeft));
}
function isProtectedHomeland(state, countryId, attacker = null) {
  if (!state || state.tutorial || !countryId) return false;
  if (![3, 10].includes(Number(state.durationMin))) return false;
  if (matchElapsedSec(state) >= HOMELAND_PROTECTION_SEC) return false;
  const ownerId = state.owner ? state.owner[countryId] : null;
  if (ownerId === null || ownerId === undefined) return false;
  if (attacker && attacker.id === ownerId) return false;
  const owner = playerById(state, ownerId);
  if (!owner || owner.startCountry !== countryId) return false;
  const territory = territoryOf(state, ownerId);
  return territory.length === 1 && territory[0] === countryId;
}
// 攻撃可否と海路距離の判定。
// 距離は自分の領地の中で最も近い国からの海路距離（中継国を支配していればその国から）。
// 海路800km超はシーパワーだけが遠征として攻められる（主要産業入力あり）。
// ランドパワーは中継国を取って800km以内になれば攻められる。
function attackInfo(state, player, countryId) {
  const mine = territoryOf(state, player.id);
  let viaLand = false, viaSea = false, seaKm = null, fromId = null;
  mine.forEach(id => {
    const c = byId[id];
    if ((c.neighbors || []).includes(countryId)) viaLand = true;
    if ((c.seaNeighbors || []).includes(countryId)) viaSea = true;
    const km = seaDistanceKm(id, countryId);
    if (km !== null && km > 0 && (seaKm === null || km < seaKm)) { seaKm = km; fromId = id; }
  });
  const adjacent = viaLand || viaSea;
  const expedition = !adjacent && player.faction === 'sea' && seaKm !== null && seaKm > 800;
  const protectedHomeland = isProtectedHomeland(state, countryId, player);
  return { adjacent, viaLand, viaSea, seaKm, fromId, expedition, protectedHomeland,
           attackable: !protectedHomeland && (adjacent || expedition) };
}
// シーパワーの長距離遠征先一覧（隣接していない沿岸国で、最寄り自領地から海路800km超）
function expeditionTargets(state, player) {
  if (player.faction !== 'sea') return [];
  const mine = new Set(territoryOf(state, player.id));
  const result = [];
  SEA_DIST_IDS.forEach(id => {
    if (mine.has(id)) return;
    if (isAllyOwner(state, player, state.owner[id])) return;
    if (isProtectedHomeland(state, id, player)) return;
    const info = attackInfo(state, player, id);
    if (info.expedition) result.push({ id, seaKm: info.seaKm, fromId: info.fromId });
  });
  return result;
}
function territoryOf(state, playerId) {
  return Object.keys(state.owner).filter(id => state.owner[id] === playerId);
}
// 同勢力は仲間。仲間の国は奪えない（候補にもCPUの目標にも出さない）
function playerById(state, id) { return state.players.find(p => p.id === id) || null; }
function isAllyOwner(state, player, ownerId) {
  if (state && state.mode === 'beginner') return false; // 通常モードは完全個人戦（仲間なし）
  if (ownerId === null || ownerId === undefined || ownerId === player.id) return false;
  const owner = playerById(state, ownerId);
  return !!owner && owner.faction === player.faction;
}
// 自分の領地に隣接する未所有国（敵国含む）と、最も近い自領地までの地図座標距離
function frontierOf(state, playerId) {
  const player = playerById(state, playerId);
  const mine = territoryOf(state, playerId);
  const mineSet = new Set(mine);
  const result = new Map();
  mine.forEach(id => {
    const c = byId[id];
    [...(c.neighbors || []), ...(c.seaNeighbors || [])].forEach(nid => {
      if (mineSet.has(nid) || !byId[nid]) return;
      if (player && isAllyOwner(state, player, state.owner[nid])) return; // 仲間の国は攻められない
      if (player && isProtectedHomeland(state, nid, player)) return; // 保護中の母国は候補・CPU目標に出さない
      const t = byId[nid];
      const dxRaw = Math.abs(t.x - c.x);
      const d = Math.hypot(Math.min(dxRaw, 1000 - dxRaw), t.y - c.y); // オーサグラフの左右継ぎ目を跨ぐ距離
      const seaKm = (c.seaNeighbors || []).includes(nid) ? seaDistanceKm(id, nid) : null;
      if (!result.has(nid)) {
        result.set(nid, { id: nid, dist: d, seaKm, expedition: false });
      } else {
        const cur = result.get(nid);
        if (d < cur.dist) cur.dist = d;
        if (seaKm !== null && (cur.seaKm === null || seaKm < cur.seaKm)) cur.seaKm = seaKm;
      }
    });
  });
  return [...result.values()];
}
// 候補3択: 近い国2つ＋ランダム1つ。数字1〜9を重複なしで割り当てる
// （0は母国防衛専用。2026-12-27ユーザー指示）。
// 地政学スコア（GDP＋位置）が高い国ほど出やすい（スコアの低い国も除外しない）。
// 近い2枠は、近い順6カ国の中から「近さ×地政学スコア」の重みで選ぶ。
// シーパワーのランダム枠は25%の確率で長距離遠征先になる（候補が遠征先で埋まらないよう1枠だけ）。
function generateCandidates(state, player, rng) {
  rng = rng || Math.random;
  const frontier = frontierOf(state, player.id);
  const expeditions = expeditionTargets(state, player);
  if (frontier.length === 0 && expeditions.length === 0) return [];
  const sorted = [...frontier].sort((a, b) => a.dist - b.dist);
  const picked = []; // {id, seaKm, expedition}
  const nearPool = sorted.slice(0, 6);
  while (picked.length < Math.min(2, nearPool.length)) {
    const rest = nearPool.filter(f => !picked.some(p => p.id === f.id));
    const f = weightedPick(rest, rng, x => x.id,
      x => countryValueWeight(x.id) / (1 + x.dist / 60));
    picked.push({ id: f.id, seaKm: f.seaKm, expedition: false });
  }
  if (picked.length < 3 && expeditions.length > 0 && rng() < 0.25) {
    // 遠征先は半分はリムランドを優先して出す。その中でも地政学スコアの高い国が出やすい
    const keyExp = expeditions.filter(e => isRimland(e.id));
    const pool = (keyExp.length > 0 && rng() < 0.5) ? keyExp : expeditions;
    const e = weightedPick(pool, rng, x => x.id);
    picked.push({ id: e.id, seaKm: e.seaKm, expedition: true });
  }
  const rest = sorted.filter(f => !picked.some(p => p.id === f.id));
  if (rest.length > 0 && picked.length < 3) {
    const f = weightedPick(rest, rng, x => x.id);
    picked.push({ id: f.id, seaKm: f.seaKm, expedition: false });
  }
  // 候補が3未満なら近い順で補う
  for (const f of sorted) {
    if (picked.length >= 3) break;
    if (!picked.some(p => p.id === f.id)) picked.push({ id: f.id, seaKm: f.seaKm, expedition: false });
  }
  const digits = [];
  while (digits.length < picked.length) {
    const d = 1 + Math.floor(rng() * 9); // 1〜9（0は母国防衛専用）
    if (!digits.includes(d)) digits.push(d);
  }
  return picked.map((p, i) => ({ countryId: p.id, digit: digits[i], seaKm: p.seaKm, expedition: p.expedition }));
}
function keySetFor(player, durationMin) {
  return ALL_RIMLAND;
}
function holdingCount(state, player, durationMin) {
  return keySetFor(player, durationMin).filter(id => state.owner[id] === player.id).length;
}
// ---- 勢力単位の勝敗判定 ----
// 地政学モード: 両陣営ともリムランド59カ国・地域のGPシェア（合計2521に
// 対する獲得GPの割合）を競う。時間切れはシェアが多い陣営の勝利、
// 同シェア（同GP）なら引き分け。
// 通常モード（2026-12-27変更）: 自国GP最大化が目的で、陣営の勝利ではない。
// 時間切れ時に個人GP（保有国GP合計）が最大の人が1位、同GPは同順位。
// リムランド全制圧での即時勝利はない（相手陣営全滅での終了は両モード共通）。
// 陣営バーは廃止し、各国GP積み上げ棒グラフ1行を表示する。
function keySetForFaction(faction, durationMin) {
  return ALL_RIMLAND;
}
function factionPlayers(state, faction) {
  return state.players.filter(p => p.faction === faction);
}
function factionTerritoryCount(state, faction) {
  const ids = new Set(factionPlayers(state, faction).map(p => p.id));
  return Object.keys(state.owner).filter(id => ids.has(state.owner[id])).length;
}
function factionHoldingCount(state, faction, durationMin) {
  const ids = new Set(factionPlayers(state, faction).map(p => p.id));
  return keySetForFaction(faction, durationMin).filter(id => ids.has(state.owner[id])).length;
}
// 勢力の判定指標（地政学のみ）: リムランド59カ国・地域の獲得GP（シェアと同順）
function factionMetric(state, faction) {
  return factionKeyGp(state, faction);
}
// 陣営バーの表示値（地政学のみ。通常モードは積み上げ棒グラフ1行で、陣営バーはない）
function factionBarValues(state) {
  const sea = factionMetric(state, 'sea');
  const land = factionMetric(state, 'land');
  return { beginner: false, sea, land,
    seaPct: keyGpShare(state, 'sea') * 100,
    landPct: keyGpShare(state, 'land') * 100,
    seaLabel: `リムランドGP${sea}（${keySharePctText(state, 'sea')}）`,
    landLabel: `リムランドGP${land}（${keySharePctText(state, 'land')}）`,
    seaStars: factionHoldingCount(state, 'sea', state.durationMin),
    landStars: factionHoldingCount(state, 'land', state.durationMin) };
}
// 即時勝利した勢力があれば返す（地政学のみ。画面・説明には明示しない裏ルール。
// 通常モードには即時勝利はない）
function instantWinnerFaction(state) {
  if (state.mode === 'beginner') return null;
  for (const faction of ['sea', 'land']) {
    if (factionPlayers(state, faction).length &&
        factionHoldingCount(state, faction, state.durationMin) >= ALL_RIMLAND.length) return faction;
  }
  return null;
}
// 時間切れ判定（地政学のみ）: 勝者勢力（'sea'/'land'）、同シェアなら null（引き分け）
function winnerFactionAtTimeUp(state) {
  const sea = factionMetric(state, 'sea');
  const land = factionMetric(state, 'land');
  if (sea === land) return null;
  return sea > land ? 'sea' : 'land';
}
// ---- 個人成績ΔGP（v2026.12.25.6、旧点数を廃止してGPに一本化）----
// ΔGP = 現在の個人GP合計 − 開始国のGP。国を取れば増え、取られれば減る
// （マイナスもあり得る）。リムランドの価値もGPに含まれるため別途加点はしない。
// 所有国と開始国から全員分を同じ条件で計算できるため、オンラインでも共通。
// 正確さはΔGPに含めず、自分の分だけ別表示する（公平のため）。
function playerKeypointCount(state, player) {
  return keySetFor(player, state.durationMin).filter(id => state.owner[id] === player.id).length;
}
function scoreRuleText() {
  if (G && G.mode === 'beginner') {
    return '国を取り合って、国力1位を目指せ！ 国を取るほど国力が増えます。時間切れのとき、国力（保有する国の価値の合計）が一番大きい人が1位です（同点は同順位）。差分は現在の国力−開始国の国力で、国を取れば増え、取られれば減ります（正確さは自分の分だけ別表示）';
  }
  return `GP＝地政学視点の国力。地政学モードの勝敗はリムランド59カ国・地域のGPシェア（リムランド合計GP${KEY_TOTAL_GP}に対する獲得GP。国のGPそのまま）。個人順位はリムランド獲得GP順（同値はΔGP順）。ΔGPは現在のGP合計−開始国のGPで、国を取れば増え、取られれば減ります（正確さは自分の分だけ別表示）`;
}
// 制圧を確定させる。イベント配列を返す
function capture(state, player, countryId) {
  const prevOwner = state.owner[countryId];
  state.owner[countryId] = player.id;
  player.captures = (player.captures || 0) + 1;
  if (state.collectionMatch && player.id === state.myId) {
    state.collectionCapturedGp = (state.collectionCapturedGp || 0) + countryValue(countryId);
    state.collectionCaptures = (state.collectionCaptures || 0) + 1;
  }
  const events = [{ type: 'capture', playerId: player.id, countryId, prevOwner }];
  state.players.forEach(p => {
    if (p.alive && territoryOf(state, p.id).length === 0) {
      p.alive = false;
      events.push({ type: 'eliminated', playerId: p.id });
    }
  });
  const wf = instantWinnerFaction(state);
  if (wf) events.push({ type: 'instantWin', faction: wf });
  return events;
}
// ===== 母国防衛 =====
// 防衛できるのは自分の母国（開始国）だけ。味方の母国は防衛できない。
// 防衛側は母国の国名だけを打ち、先に打ち終えればその時点で母国を
// 攻撃している全ての攻撃を退ける。攻める側は従来どおり国名＋首都＋主食等。
const CPU_DEFENSE_CHANCE = 0.5; // CPUが母国攻撃に気づいて防衛判断する確率
function attackTargetOf(state, player) {
  if (!player) return null;
  if (state.remoteAttacks && state.remoteAttacks[player.id]) return state.remoteAttacks[player.id];
  if (player.targetId) return player.targetId;
  if (player.attackTargetId) return player.attackTargetId;
  // 人間プレイヤーの攻撃対象は state.target にある（防衛中は攻撃ではない）
  if (state.target && player.id === state.myId && !state.target.defense) return state.target.countryId;
  return null;
}
function homelandAttackers(state, player) {
  if (!player || !player.startCountry || state.owner[player.startCountry] !== player.id) return [];
  if (isProtectedHomeland(state, player.startCountry)) return [];
  return state.players.filter(p => p.id !== player.id && p.alive &&
    (state.mode === 'beginner' || p.faction !== player.faction) &&
    attackTargetOf(state, p) === player.startCountry);
}
// 防衛成功: 母国を攻撃している全員の攻撃を中止させる。退けた攻撃者を返す。
function repelHomelandAttackers(state, player) {
  const attackers = homelandAttackers(state, player);
  attackers.forEach(p => {
    p.targetId = null;
    p.progress = 0;
    p.pendingAttack = false;
    p.attackTargetId = null;
    if (state.remoteAttacks) delete state.remoteAttacks[p.id];
  });
  return attackers;
}
// CPUの防衛判断と進行。防衛中（判断含む）ならイベント配列、そうでなければ null。
// 母国が攻められたら一定確率で現在の攻撃を中止して防衛に入る（判断は攻撃が
// 続いている間1回だけ。攻撃が止めば次の攻撃で改めて判断する）。
function tickCpuDefense(state, cpu, dt, rng) {
  rng = rng || Math.random;
  const attackers = homelandAttackers(state, cpu);
  if (attackers.length === 0) {
    cpu.defending = false;
    cpu.defenseProgress = 0;
    cpu.defenseDecided = false;
    return null;
  }
  if (!cpu.defending) {
    if (cpu.defenseDecided) return null;
    cpu.defenseDecided = true;
    if (rng() >= CPU_DEFENSE_CHANCE) return null; // 防衛しない判断（攻撃を続ける）
    cpu.defending = true;
    cpu.targetId = null;
    cpu.progress = 0;
    cpu.pendingAttack = false;
    cpu.defenseProgress = 0;
    cpu.defenseTotal = shortest(byId[cpu.startCountry].keys);
    return [{ type: 'cpuDefenseStart', playerId: cpu.id, countryId: cpu.startCountry }];
  }
  cpu.defenseProgress += (cpu.speed || 2.2) * dt * (0.85 + rng() * 0.3);
  if (cpu.defenseProgress >= cpu.defenseTotal) {
    const repelled = repelHomelandAttackers(state, cpu);
    cpu.defending = false;
    cpu.defenseProgress = 0;
    cpu.defenseDecided = false;
    return [{ type: 'defenseSuccess', playerId: cpu.id, countryId: cpu.startCountry,
              attackerIds: repelled.map(p => p.id) }];
  }
  return [];
}
// 通常モード用: 攻められる隣接国（仲間所有はfrontierOfで除外）から、
// 地政学スコアが高い国ほど出やすい重み付き抽選で1国選ぶ（スコアの低い国も除外しない）
function chooseRandomTarget(state, player, rng) {
  rng = rng || Math.random;
  const frontier = frontierOf(state, player.id);
  // 通常モードでもシーパワーはたまに長距離遠征先が提示される（15%）
  const expeditions = expeditionTargets(state, player);
  if (expeditions.length > 0 && (frontier.length === 0 || rng() < 0.15)) {
    return weightedPick(expeditions, rng, x => x.id).id;
  }
  if (frontier.length === 0) return null;
  return weightedPick(frontier, rng, x => x.id).id;
}
// CPUの目標選択: 通常モードは地政学スコア重み付きランダム、地政学モードは安い国・リムランド・スコアの高い国を優先
function chooseCpuTarget(state, cpu, rng) {
  rng = rng || Math.random;
  if (state.mode === 'beginner') return chooseRandomTarget(state, cpu, rng);
  const frontier = frontierOf(state, cpu.id);
  const expeditions = expeditionTargets(state, cpu); // ランドパワーは空
  if (frontier.length === 0 && expeditions.length === 0) return null;
  const keySet = new Set(ALL_RIMLAND);
  const scored = [
    ...frontier.map(f => ({ id: f.id, expedition: false })),
    ...expeditions.map(e => ({ id: e.id, expedition: true })),
  ].map(f => {
    const c = byId[f.id];
    let score = costFor(c, cpu.faction, state.owner[f.id], cpu.id, { expedition: f.expedition, collectionFull: !!(state.collectionFull || cpu.collectionFull) });
    if (keySet.has(f.id)) score -= 4 + rimlandValue(f.id) * 0.08; // リムランドはGPが大きいほど優先
    score -= countryValue(f.id) * 0.06; // 地政学スコアの高い国を狙いやすく（最大で約-5）
    if (state.owner[f.id] !== null && state.owner[f.id] !== undefined) score += 3; // 奪還は後回し気味
    if (f.expedition) score += 6; // 遠征は後回し気味（リムランド遠征は例外的に選ばれやすい）
    score += rng() * 4;
    return { id: f.id, score };
  }).sort((a, b) => a.score - b.score);
  return scored[0].id;
}
// CPUをdt秒進める。イベント配列を返す
function tickCpu(state, cpu, dt, rng) {
  const events = [];
  if (!cpu.alive) return events;
  const defenseEvents = tickCpuDefense(state, cpu, dt, rng);
  if (defenseEvents) return defenseEvents;
  if (!cpu.targetId || state.owner[cpu.targetId] === cpu.id ||
      isAllyOwner(state, cpu, state.owner[cpu.targetId]) ||
      isProtectedHomeland(state, cpu.targetId, cpu)) {
    cpu.targetId = chooseCpuTarget(state, cpu, rng);
    cpu.targetExpedition = cpu.targetId ? attackInfo(state, cpu, cpu.targetId).expedition : false;
    cpu.progress = 0;
    if (cpu.targetId) events.push({ type: 'cpuTarget', playerId: cpu.id, countryId: cpu.targetId });
  }
  if (!cpu.targetId) return events;
  const target = byId[cpu.targetId];
  // コレクション戦: CPUも同じカードプールで1枚ずつ打ち、GPを削る。
  if (state.collectionMatch && typeof collectionDrawCard === 'function') {
    if (!cpu.collectionCard || cpu.collectionCardCountry !== cpu.targetId) {
      // 対象が変わった直後（攻撃開始時）は必ず国名カード
      cpu.collectionCard = collectionDrawCard(state, cpu.id, cpu.targetId,
        { first: cpu.collectionCardCountry !== cpu.targetId });
      cpu.collectionCardCountry = cpu.targetId;
      cpu.progress = 0;
    }
    const total = shortest(cpu.collectionCard.keys);
    cpu.progress += cpu.speed * dt * (0.85 + (rng ? rng() : Math.random()) * 0.3);
    cpu.progressTotal = total;
    if (cpu.progress >= total) {
      if (isAllyOwner(state, cpu, state.owner[cpu.targetId]) ||
          isProtectedHomeland(state, cpu.targetId, cpu)) {
        cpu.targetId = null; cpu.progress = 0; cpu.collectionCard = null;
        return events;
      }
      const id = cpu.targetId;
      const card = cpu.collectionCard;
      cpu.progress = 0;
      cpu.collectionCard = null;
      const applied = collectionApplyCard(state, cpu, id, card);
      if (applied.captured) {
        cpu.targetId = null;
        events.push(...applied.events);
      }
    }
    return events;
  }
  const total = costFor(target, cpu.faction, state.owner[cpu.targetId], cpu.id, { expedition: !!cpu.targetExpedition, collectionFull: !!(state.collectionFull || cpu.collectionFull) });
  cpu.progress += cpu.speed * dt * (0.85 + (rng ? rng() : Math.random()) * 0.3);
  cpu.progressTotal = total;
  if (cpu.progress >= total) {
    if (isAllyOwner(state, cpu, state.owner[cpu.targetId]) ||
        isProtectedHomeland(state, cpu.targetId, cpu)) { cpu.targetId = null; cpu.progress = 0; return events; }
    const id = cpu.targetId;
    cpu.targetId = null;
    cpu.progress = 0;
    events.push(...capture(state, cpu, id));
  }
  return events;
}
// オンライン用CPU進行: 制圧は確定させず、attack送信の意図イベントを返す（ホストが代理送信）
function tickCpuOnline(state, cpu, dt, rng) {
  const events = [];
  if (!cpu.alive) return events;
  const defenseEvents = tickCpuDefense(state, cpu, dt, rng);
  if (defenseEvents) return defenseEvents;
  if (!cpu.targetId || state.owner[cpu.targetId] === cpu.id ||
      isAllyOwner(state, cpu, state.owner[cpu.targetId]) ||
      isProtectedHomeland(state, cpu.targetId, cpu)) {
    cpu.targetId = chooseCpuTarget(state, cpu, rng);
    cpu.targetExpedition = cpu.targetId ? attackInfo(state, cpu, cpu.targetId).expedition : false;
    cpu.expectedOwner = cpu.targetId ? (state.owner[cpu.targetId] ?? null) : null;
    cpu.progress = 0;
    if (cpu.targetId) events.push({ type: 'cpuTarget', playerId: cpu.id, countryId: cpu.targetId });
  }
  if (!cpu.targetId || cpu.pendingAttack) return events;
  const target = byId[cpu.targetId];
  const total = costFor(target, cpu.faction, cpu.expectedOwner, cpu.id, { expedition: !!cpu.targetExpedition, collectionFull: !!(state.collectionFull || cpu.collectionFull) });
  cpu.progress += cpu.speed * dt * (0.85 + (rng ? rng() : Math.random()) * 0.3);
  cpu.progressTotal = total;
  if (cpu.progress >= total) {
    if (isAllyOwner(state, cpu, state.owner[cpu.targetId]) ||
        isProtectedHomeland(state, cpu.targetId, cpu)) { cpu.targetId = null; cpu.progress = 0; return events; }
    events.push({ type: 'cpuAttack', playerId: cpu.id, countryId: cpu.targetId, expectedOwner: cpu.expectedOwner ?? null });
    cpu.pendingAttack = true;
    cpu.pendingSince = Date.now();
  }
  return events;
}
// ローマ字入力は音節ごとの許容パターンで判定する（組み合わせを列挙しない）。
// 例: burajiru / buraziru、韓国 kannkoku、紅茶 koutixya、
// 長い国名でも各音節のゆれ（nn・x/l小文字・長音省略等）が自由に組み合わさる。
const ROMAJI_SYLLABLE_VARIANTS = {
  shi:['si'], si:['shi'], chi:['ti'], tsu:['tu'], tu:['tsu'],
  fu:['hu'], hu:['fu'], ji:['zi','di'], zi:['ji'],
  ja:['jya','zya'], ju:['jyu','zyu'], jo:['jyo','zyo'],
  jya:['ja','zya'], jyu:['ju','zyu'], jyo:['jo','zyo'],
  zya:['ja','jya'], zyu:['ju','jyu'], zyo:['jo','jyo'],
  sha:['sya'], shu:['syu'], sho:['syo'], sya:['sha'], syu:['shu'], syo:['sho'],
  cha:['tya'], chu:['tyu'], cho:['tyo'], tya:['cha'], tyu:['chu'], tyo:['cho'],
  che:['tye'], she:['sye'], je:['jye','zye'],
  tye:['che'], sye:['she'], jye:['je','zye'], zye:['je','jye'],
  wi:['ui'], we:['ue'], vi:['bi'],
  fa:['hua'], fi:['hui'], fe:['hue'], fo:['huo'],
  di:['dyi'], du:['dyu'],
};
function romajiSmallForms(s) {
  const out = [];
  const iForm = { sh:'shi', ch:'chi', j:'ji', ky:'ki', gy:'gi', ny:'ni',
    hy:'hi', my:'mi', ry:'ri', by:'bi', py:'pi', sy:'si', ty:'ti',
    zy:'zi', jy:'ji' };
  let m;
  if ((m = s.match(/^(ky|gy|ny|hy|my|ry|by|py)(a|u|o)$/)) ||
      (m = s.match(/^(sh|ch|j|sy|ty|zy|jy)(a|u|o)$/))) {
    for (const p of ['x', 'l']) out.push(iForm[m[1]] + p + 'y' + m[2]);
  } else if ((m = s.match(/^(sh|ch|j|sy|ty|zy|jy)e$/))) {
    for (const p of ['x', 'l']) out.push(iForm[m[1]] + p + 'e');
  }
  if ((m = s.match(/^f([aifeo])$/))) for (const p of ['x', 'l']) out.push('hu' + p + m[1]);
  if ((m = s.match(/^w([ie])$/))) for (const p of ['x', 'l']) out.push('u' + p + m[1]);
  if ((m = s.match(/^v([aiueo])$/))) for (const p of ['x', 'l']) out.push('vu' + p + m[1]);
  if (s === 'ti') for (const p of ['x', 'l']) out.push('te' + p + 'i');
  if (s === 'di') for (const p of ['x', 'l']) out.push('de' + p + 'i');
  if (s === 'du') for (const p of ['x', 'l']) out.push('do' + p + 'u');
  if (s === 'tu') for (const p of ['x', 'l']) out.push('to' + p + 'u');
  if ((m = s.match(/^ts([aieo])$/))) for (const p of ['x', 'l']) out.push('tsu' + p + m[1]);
  if ((m = s.match(/^([kg])wa$/))) for (const p of ['x', 'l']) out.push(m[1] + 'u' + p + 'wa');
  if (s === 'ye') for (const p of ['x', 'l']) out.push('i' + p + 'e');
  // にゃ行は「ん＋や行」とも打てる（ヴィリニュス virinnyusu）。
  // 逆に「ん＋や行」が正しい読み（金融 kinnyuu、平壌 pyonnyan）は
  // データ側のキー自体を nn 表記にして、かな変換で「にゃ行」に化けないようにする
  if ((m = s.match(/^ny([auo])$/))) out.push('nny' + m[1]);
  return out;
}
function romajiSyllableOptions(s) {
  const seen = new Set([s]);
  let frontier = [s];
  for (let round = 0; round < 3; round++) {
    const next = [];
    for (const cur of frontier) {
      for (const v of [...(ROMAJI_SYLLABLE_VARIANTS[cur] || []), ...romajiSmallForms(cur)]) {
        if (!seen.has(v)) { seen.add(v); next.push(v); }
      }
    }
    frontier = next;
  }
  return [...seen];
}
const ROMAJI_SYLLABLES = new Set((
  'shi chi tsu sha shu sho cha chu cho che she ' +
  'jya jyu jyo zya zyu zyo sya syu syo tya tyu tyo tye sye jye zye ' +
  'kya kyu kyo gya gyu gyo nya nyu nyo hya hyu hyo mya myu myo ' +
  'rya ryu ryo bya byu byo pya pyu pyo dya dyu dyo tsa tsi tse tso kwa gwa ' +
  'ka ki ku ke ko ga gi gu ge go sa si su se so za zi zu ze zo ' +
  'ta ti tu te to da di du de do na ni nu ne no ha hi hu he ho ' +
  'ba bi bu be bo pa pi pu pe po ma mi mu me mo ya yi yu ye yo ' +
  'ra ri ru re ro wa wi wu we wo ja ji ju jo je fa fi fu fe fo ' +
  'va vi vu ve vo'
).split(' '));
// キーを音節トークン列（各トークンは許容表記の配列）に分解する
const ROMAJI_TOKEN_CACHE = new Map();
function romajiTokens(key) {
  if (ROMAJI_TOKEN_CACHE.has(key)) return ROMAJI_TOKEN_CACHE.get(key);
  const raw = []; // {kind:'syllable'|'n'|'sokuon'|'hyphen', text}
  let i = 0;
  while (i < key.length) {
    const rest = key.slice(i);
    if (key[i] === '-') { raw.push({ kind:'hyphen', text:'-' }); i++; continue; }
    // nn＋y・nn＋子音は「ん＋や行／子音行」（金融 kinnyuu＝きんゆう、
    // 平壌 pyonnyan＝ぴょんやん）。nn をまとめて「ん」とし、次を
    // にゃ行にしない。判定側は n／nn 両対応なので kinyuu・pyonyan も通る。
    // nn＋母音は「ん＋な行」（天然 tennengasu）なので下の通常処理に任せる。
    if (key.startsWith('nn', i) && !'aiueo'.includes(key[i + 2] || '')) {
      raw.push({ kind:'n', text:'n' }); i += 2; continue;
    }
    // ん: 母音・y が続かない n（nn の1文字目も含む）
    if (key[i] === 'n' && (i + 1 >= key.length || !'aiueoy'.includes(key[i + 1]) ||
        (key[i + 1] === 'n' && i + 2 < key.length && 'aiueoy'.includes(key[i + 2])))) {
      raw.push({ kind:'n', text:'n' }); i++; continue;
    }
    // っ: 子音の重ね、tch / cch
    if (i + 1 < key.length && key[i] === key[i + 1] && 'bcdfgklmpqrstvwxz'.includes(key[i])) {
      raw.push({ kind:'sokuon', text:key[i] }); i++; continue;
    }
    if ((key[i] === 't' || key[i] === 'c') && rest.startsWith('ch', 1)) {
      raw.push({ kind:'sokuon', text:key[i] }); i++; continue;
    }
    let matched = null;
    for (const len of [3, 2, 1]) {
      const sub = rest.slice(0, len);
      if (ROMAJI_SYLLABLES.has(sub) || (len === 1 && 'aiueo'.includes(sub))) { matched = sub; break; }
    }
    if (!matched) { raw.push({ kind:'syllable', text:key[i] }); i++; continue; }
    raw.push({ kind:'syllable', text:matched }); i += matched.length;
  }
  // 長音の統合: ou（こう→kou/ko/koo/ko-u）、uu（きゅう→kyuu/kyu/kyu-u）、ei（れい→rei/re/ree）
  const merged = [];
  for (let j = 0; j < raw.length; j++) {
    const cur = raw[j], nxt = raw[j + 1];
    if (cur.kind === 'syllable' && nxt && nxt.kind === 'syllable' &&
        ((cur.text.endsWith('o') && nxt.text === 'u') ||
         (cur.text.endsWith('u') && nxt.text === 'u') ||
         (cur.text.endsWith('e') && nxt.text === 'i'))) {
      const opts = new Set();
      for (const o of romajiSyllableOptions(cur.text)) {
        opts.add(o + nxt.text);
        opts.add(o);
        opts.add(o + '-' + nxt.text);
        if (o.endsWith('o')) opts.add(o + 'o');
        if (o.endsWith('e')) opts.add(o + 'e');
      }
      merged.push([...opts]);
      j++;
      continue;
    }
    if (cur.kind === 'n') {
      const nextText = nxt ? nxt.text : '';
      const opts = ['n', 'nn'];
      if ('bpm'.includes(nextText[0] || '')) opts.push('m');
      merged.push(opts);
    } else if (cur.kind === 'sokuon') {
      merged.push([cur.text, 'xtu', 'ltu', 'xtsu', 'ltsu']);
    } else if (cur.kind === 'hyphen') {
      const prev = raw[j - 1];
      const prevVowel = prev && prev.kind === 'syllable'
        ? [...prev.text].reverse().find(c => 'aiueo'.includes(c)) : null;
      merged.push(prevVowel ? ['-', '', prevVowel] : ['-', '']);
    } else {
      merged.push(romajiSyllableOptions(cur.text));
    }
  }
  ROMAJI_TOKEN_CACHE.set(key, merged);
  return merged;
}
// typed が keys のどれかの許容表記の途中までと一致するか（音節DP）
function romajiMatch(typed, keys, completeOnly) {
  for (const key of keys) {
    const tokens = romajiTokens(key);
    let positions = new Set([0]);
    let ok = true;
    for (const options of tokens) {
      const next = new Set();
      for (const pos of positions) {
        for (const opt of options) {
          if (typed.startsWith(opt, pos)) next.add(pos + opt.length);
          else if (!completeOnly && opt.startsWith(typed.slice(pos))) return true;
        }
      }
      positions = next;
      if (!positions.size) { ok = false; break; }
    }
    if (ok && positions.has(typed.length)) return true;
  }
  return false;
}
function romajiIsPrefix(typed, keys) { return romajiMatch(typed, keys, false); }
function romajiIsComplete(typed, keys) { return romajiMatch(typed, keys, true); }

