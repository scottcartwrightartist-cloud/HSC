'use strict';

const HospitalWard = (() => {
  const labels = {
    ward: ['HOSPITAL WARD', 'PATIENT CARE', '#184f58'],
    beds: ['PATIENT BAYS', '01 — 04', '#27616a'],
    exit: ['FIRE EXIT', 'KEEP CLEAR  ›', '#167152'],
    hand: ['HANDWASHING', 'KEEP HANDS CLEAN', '#24637a'],
    ppe: ['PPE', 'APRONS AND GLOVES', '#24637a'],
    waste: ['WASTE STATION', 'CHECK BEFORE DISPOSAL', '#44546d'],
    clinical: ['CLINICAL', 'WASTE', '#8d571f'],
    general: ['GENERAL', 'WASTE', '#344248'],
    store: ['CLEANING STORE', 'AUTHORISED STAFF', '#426774'],
    stock: ['SUPPLIES', 'CLEANING PROCEDURES', '#426774'],
    equipment: ['EQUIPMENT BAY', 'REPORT ANY FAULTS', '#365b72'],
    cleaning: ['CALL', 'CLEANING', '#33656a'],
    assist: ['CALL', 'WARD STAFF', '#33656a'],
    sign: ['CAUTION', 'WET FLOOR', '#a2611b'],
    'bed-1': ['BAY 01', 'PATIENT CARE', '#3c7781'],
    'bed-2': ['BAY 02', 'PATIENT CARE', '#3c7781'],
    'bed-3': ['BAY 03', 'PATIENT CARE', '#3c7781'],
    'bed-4': ['BAY 04', 'PATIENT CARE', '#3c7781']
  };
  const beds = [-8.05, -3.65, 2.5, 7.55];
  const fixtures = [
    ...beds.map(x => [x, -6.64, 1.81, 3.14]),
    ...beds.map(x => [x + 1.35, -7.15, .89, .93]),
    [-10.67, -2.18, 1.13, 1.65], [2.9, -4.17, .7, .73],
    [-.1, -5.75, 1.45, .8], [-8.65, 8.68, 1.42, .67],
    [-7.8, 8.88, .65, .32], [-1.12, 6.76, 1.77, .82], [4.45, 8.72, 1.65, .74],
    [-.34, 2.43, .42, .42], [5.83, -2.33, .55, .55], [6.38, 8.27, .45, .48],
    [-10.76, 4.18, 1.12, 1.04], [-10.76, 5.71, .95, 1.1],
    [8.66, -3.34, 1.73, .85], [10.75, -5.6, .83, 2.6], [10.4, -7.86, 1.15, .75],
    [8.6, 8.3, 1.8, .83], [11.25, -2.15, .54, 1.75], [11.25, 2.56, .55, 1.64]
  ];

  function shadow(mesh, x, z, w, d, tone = '719291') {
    mesh.ellipse(x, .014, z, w, d, tone, 12);
  }

  function castor(mesh, x, y, z) {
    mesh.box(x, y + .11, z, .055, .13, .055, '718486');
    mesh.box(x, y, z, .13, .13, .084, '34494f');
    mesh.box(x, y + .026, z + .043, .053, .055, .014, '89a3a8');
  }

  function cabinet(mesh, x, z, w = .77, d = .66, h = .9, colour = 'a0c4c6') {
    shadow(mesh, x, z, w + .24, d + .22, '84aaa9');
    mesh.box(x, .06, z, w, h - .06, d, colour);
    mesh.box(x, h, z, w + .08, .077, d + .07, 'e4f3ed');
    mesh.box(x, .19, z + d / 2, w - .09, h - .26, .035, colour);
    mesh.box(x, h * .72, z + d / 2 + .028, w * .32, .047, .027, '52757b');
  }

  function plant(mesh, x, z) {
    shadow(mesh, x, z, .82, .75);
    mesh.ellipse(x, .02, z, .68, .68, 'c4e1db', 10, .55);
    mesh.ellipse(x, .56, z, .60, .6, '514f3f', 10);
    for (let i = 0; i < 6; i++) {
      const a = i * 2.38;
      mesh.place(x, .51, z, a, () => {
        mesh.box(0, .13, .13, .075, .42, .08, '417560');
        mesh.box(.04, .39 + (i % 3) * .10, .18, .24, .2, .45, i % 2 ? '5d9f7d' : '407e6a');
        mesh.box(.01, .52 + (i % 3) * .1, .08, .16, .13, .21, '72ac83');
      });
    }
  }

  function staff(mesh, x, z, yaw, style, walk = 0) {
    const {top, trousers, skin, hair, role} = style;
    shadow(mesh, x, z, .64, .46, '759c98');
    mesh.place(x, 0, z, yaw, () => {
      for (const side of [-1, 1]) {
        const stride = side * walk;
        mesh.box(side * .153, .105, stride, .235, .665, .25, trousers);
        mesh.box(side * .153, .028, .062 + stride, .249, .14, .41, 'e0ebea');
        mesh.box(side * .153, .02, .078 + stride, .25, .045, .425, '678084');
        mesh.box(side * .385, 1.1, -stride / 1.35, .175, .34, .26, top);
        mesh.box(side * .395, .83, -stride / 1.35 + .034, .152, .30, .184, skin);
      }
      mesh.box(0, .655, 0, .554, .783, .385, top);
      mesh.box(0, .695, .20, .55, .051, .016, trousers);
      mesh.box(0, 1.36, .035, .176, .17, .169, skin);
      mesh.box(0, 1.48, .028, .463, .435, .399, skin);
      mesh.box(0, 1.82, .035, .494, .136, .435, hair);
      mesh.box(0, 1.60, -.16, .48, .24, .094, hair);
      mesh.box(-.207, 1.752, .054, .074, .128, .382, hair);
      for (const eye of [-.115, .115]) mesh.box(eye, 1.66, .231, .043, .048, .012, '273e41');
      mesh.box(0, 1.557, .236, .089, .017, .013, '754e49');
      if (role === 'visitor') return;
      mesh.box(.151, 1.143, .204, .129, .157, .025, 'e7f1da');
      mesh.box(.151, 1.238, .22, .123, .038, .013, '50a98f');
      if (role === 'apron') mesh.box(0, .67, .232, .462, .455, .034, '87cbd2');
    });
  }

  const supervisorStyle = {top: '276b72', trousers: '294654', skin: 'bd8465', hair: '27343a'};
  const nurseStyle = {top: '4879a3', trousers: '365b76', skin: 'e6b194', hair: '553e37'};
  const careStyle = {top: '6a6ba1', trousers: '485276', skin: '9d6f56', hair: '282c31'};
  const visitorStyle = {top: 'be8256', trousers: '536675', skin: 'e9ad8d', hair: '4d3a35', role: 'visitor'};
  const traineeStyle = {top: '53958d', trousers: '2e5259', skin: 'b87a5e', hair: '302b35'};

  function bed(mesh, x, index) {
    const occupied = index !== 2;
    const blankets = ['679da9', '7b9abb', '62a9a4', '8d91bd'];
    mesh.place(x, 0, -6.65, 0, () => {
      shadow(mesh, 0, 0, 2.28, 3.57);
      for (const side of [-1, 1]) {
        for (const end of [-1, 1]) castor(mesh, side * .65, .015, end * 1.22);
        mesh.box(side * .68, .28, 0, .11, .39, 2.72, '79979c');
        mesh.box(side * .85, .92, -.08, .07, .47, .08, 'd9ecea');
        mesh.box(side * .85, .92, -.93, .07, .47, .08, 'd9ecea');
        mesh.box(side * .85, 1.305, -.50, .08, .076, .98, 'd9ecea');
      }
      mesh.box(0, .5, 0, 1.59, .16, 2.92, '638a92');
      mesh.box(0, .65, 0, 1.66, .23, 2.86, 'd6eded');
      mesh.box(0, .87, 0, 1.62, .16, 2.81, 'ecf8f1');
      mesh.box(0, .60, -1.47, 1.78, .75, .12, 'b5dad8');
      mesh.box(0, .60, 1.48, 1.75, .54, .135, 'b1d6d4');
      mesh.box(0, 1.01, 1.56, 1.36, .079, .035, '467d82');
      mesh.box(0, 1.036, -.98, 1.13, .14, .55, 'f1f9f0');
      if (occupied) {
        const skin = ['b78369', 'dfaf90', 'ac876e', 'a66e55'][index];
        mesh.box(0, 1.078, -.83, .43, .34, .49, skin);
        mesh.box(0, 1.103, -1.07, .446, .328, .1, index % 2 ? '4b4b44' : '4e3f37');
        mesh.box(0, 1.035, -.28, .76, .208, .59, '92babc');
        for (const side of [-1, 1]) {
          mesh.box(side * .16, 1.422, -.804, .048, .007, .039, '3c4446');
          mesh.box(side * .47, 1.03, -.15, .144, .17, .61, skin);
        }
      }
      mesh.box(0, 1.018, .59, 1.54, occupied ? .18 : .079, 1.36, blankets[index]);
      mesh.box(0, occupied ? 1.202 : 1.101, .03, 1.55, .022, .15, index === 2 ? 'bce0d6' : 'c2dfde');
      mesh.box(0, 1.02, 1.26, 1.55, .09, .15, blankets[index]);
    });
    cabinet(mesh, x + 1.38, -7.23);
    mesh.box(x + 1.37, 1.01, -7.15, .17, .22, .17, '84bad1');
    mesh.box(x + 1.37, 1.22, -7.15, .181, .028, .18, 'c9e9ed');
  }

  function border(mesh) {
    const tile = ['b0d0cc', 'afd0cb', 'b7d5ce', 'aacbc9', 'b1d1cd', 'b4d3cf'];
    for (let x = 0; x < 16; x++) {
      for (let z = 0; z < 13; z++) {
        const gx = x * 1.5 - 11.25, gz = z * 1.5 - 9;
        const tint = z === 5 || z === 6 ? ['8cb6ae', '92bbb3', '96bcb3'][(x + z) % 3] : tile[(19 * x + 11 * z + x * z) % tile.length];
        mesh.box(gx, -.10, gz, 1.476, .10, 1.476, tint);
      }
    }
    mesh.box(0, -.115, 0, 24.4, .105, 19.55, '8eaaa8');
    for (const z of [-2.24, .74]) mesh.box(0, .002, z, 23.6, .005, .04, 'd0e7d9');
    for (const z of [-9.54, 9.54]) {
      mesh.box(0, 0, z, 24.15, .99, .23, '557f86');
      mesh.box(0, .99, z, 24.15, .15, .27, '3d737a');
      mesh.box(0, 1.14, z, 24.15, .8, .23, 'b1cfce');
      mesh.box(0, 3.93, z, 24.15, .37, .23, 'a7c8cd');
      mesh.box(0, 3.86, z, 24.15, .14, .28, '487c87');
      for (let i = -11; i <= 11; i += 2) {
        mesh.box(i + .95, 1.94, z, 1.85, 1.91, .17, (i + 16) % 3 ? '80b6c5' : '90c1ce');
        mesh.box(i + .60, 2.05, z + .096, .12, 1.74, .028, 'a1ccd5');
        mesh.box(i + 1.42, 2.05, z + .096, .028, 1.74, .03, 'a3d0da');
        mesh.box(i + 1.88, 1.92, z, .115, 1.98, .29, '547f8c');
      }
      mesh.box(0, 2.6, z, 24.15, .067, .30, '618993');
    }
    for (const x of [-12, 12]) {
      mesh.box(x, 0, 0, .245, 4.16, 19.3, 'a4c4c5');
      mesh.box(x, .02, 0, .29, .93, 19.3, '618e94');
      mesh.box(x, .98, 0, .33, .115, 19.3, '416e78');
      mesh.box(x, 3.83, 0, .40, .14, 19.35, '64919e');
      for (const z of [-6.5, -2.7, 2.8, 6.5]) mesh.box(x - Math.sign(x) * .08, 0, z, .42, 4.15, .27, '82adb3');
    }
    mesh.box(0, 4.26, 0, 24.11, .19, 19.29, 'bbd5d2');
    for (const x of [-9, -6, -3, 0, 3, 6, 9]) mesh.box(x, 4.238, 0, .035, .04, 19.21, 'abcacb');
    for (const z of [-6, -3, 0, 3, 6]) mesh.box(0, 4.236, z, 24.02, .04, .035, 'abcacb');
    for (const x of [-10.1, -5.6, -.4, 4.95, 10.2]) {
      mesh.box(x, 4.04, -6.70, .31, .085, 5.54, '6996a4');
      for (const z of [-8.0, -5.75]) {
        mesh.box(x, 3.9, z, .67, .17, 1.37, '688f9f');
        mesh.box(x, 3.885, z, .52, .04, 1.18, 'f2f9e5');
      }
    }
    for (const x of [-10.1, -4.5, 2.4, 7.4, 10.2]) {
      mesh.box(x, 4.03, .31, 1.68, .17, .52, '76a2ab');
      mesh.box(x, 4.012, .31, 1.49, .035, .39, 'e7f6e6');
    }
  }

  function handStation(mesh) {
    const x = -8.65;
    mesh.box(x, .05, 8.76, 1.27, .93, .44, '86b5b8');
    mesh.box(x, .91, 8.65, 1.37, .174, .65, 'e5f2eb');
    mesh.box(x, 1.083, 8.62, .89, .024, .42, 'a2c6c9');
    mesh.box(x, 1.105, 8.85, .08, .20, .09, '739da4');
    mesh.box(x, 1.28, 8.75, .08, .048, .25, '739da4');
    mesh.box(x + .47, 1.09, 8.68, .23, .245, .20, '5dabb0');
    mesh.place(x, 0, 9.28, Math.PI, () => mesh.label(0, 1.5, 0, 1.65, .47, 'hand'));
    mesh.box(-7.80, 1.18, 8.98, .59, .71, .32, '43898d');
    mesh.box(-7.8, 1.47, 8.794, .49, .16, .06, 'd6e9e3');
    mesh.place(-7.8, 0, 9.277, Math.PI, () => mesh.label(0, 2.14, 0, 1.4, .47, 'ppe'));
  }

  function popupStation(mesh, x, z, key, yaw = 0) {
    shadow(mesh, x, z, .50, .50);
    mesh.place(x, 0, z, yaw, () => {
      mesh.box(0, .02, 0, .43, .10, .43, '62858e');
      mesh.box(0, .11, 0, .13, 1.03, .13, '688e96');
      mesh.box(0, 1.01, 0, .38, .38, .22, '3b6a72');
      mesh.label(0, 1.075, .116, .34, .23, key);
      mesh.box(0, 1.04, .12, .08, .04, .036, 'a2ebc6');
    });
  }

  function base(mesh) {
    border(mesh);
    beds.forEach((x, i) => {
      bed(mesh, x, i);
      mesh.label(x, 2.86, -9.31, 1.67, .50, `bed-${i + 1}`);
      mesh.box(x + 1.36, .97, -8.75, .52, .42, .17, 'e3f0e6');
      mesh.box(x + 1.36, 1.04, -8.65, .35, .25, .054, '294b57');
      mesh.box(x + 1.36, 1.17, -8.615, .218, .023, .021, '8de3ab');
    });
    mesh.label(-.6, 3.37, -9.27, 3.34, .72, 'ward');
    mesh.place(8.8, 0, 8.12, Math.PI, () => mesh.label(0, 2.65, .18, 2, .58, 'beds'));
    for (const x of [-5.77, 4.81]) {
      mesh.box(x, .015, -8.72, .21, 3.83, .22, '668c98');
      mesh.box(x, 3.73, -7.58, .10, .11, 2.65, '7fa5b0');
      for (let i = 0; i < 12; i++) {
        mesh.box(x + (i % 2) * .055, .45, -8.09 + i * .15, .065, 3.27, .17, i % 2 ? '6d9ea8' : '79a9b1');
      }
    }
    plant(mesh, -10.8, 4.2);
    plant(mesh, 10.4, -7.86);
    plant(mesh, -10.77, 5.75);
    for (const x of [8.08, 9.10]) {
      shadow(mesh, x, -3.37, .89, .87);
      mesh.box(x, .07, -3.39, .7, .4, .61, '8cafb1');
      mesh.box(x, .43, -3.35, .8, .17, .71, '69a0a1');
      mesh.box(x, .56, -3.69, .81, .63, .16, '4b8490');
    }
    // Side corridor and fire doors.
    mesh.place(11.83, 0, .18, -Math.PI / 2, () => {
      mesh.box(0, .012, -.058, 2.84, 3.29, .16, '285e64');
      mesh.box(0, .059, .062, 2.53, 3.08, .11, '719e9a');
      mesh.box(0, .05, .125, .048, 3.10, .022, '385d62');
      for (const offset of [-.69, .69]) {
        mesh.box(offset, 1.63, .126, .67, .91, .035, '416371');
        mesh.box(offset, 1.72, .149, .56, .71, .035, 'a2cbd0');
        mesh.box(offset, .98, .16, 1.07, .104, .081, 'd6e6dc');
      }
      mesh.label(0, 3.33, .23, 2.22, .55, 'exit');
    });
    for (const side of [-1, 1]) {
      mesh.box(11.30, .03, .20 + side * 1.95, .73, .85, .54, '7099a0');
      mesh.box(11.28, .85, .20 + side * 1.95, .75, .13, .62, 'b5d6d2');
    }
    for (const x of [8.4, 9.76]) mesh.line(x, .01, 4.92, x, 6.62, .055, .009, 'd8a742');
    for (const z of [4.92, 6.62]) mesh.line(8.4, .01, z, 9.76, z, .055, .009, 'd8a742');
    mesh.box(9.08, .013, 6.4, 1.07, .008, .13, 'd8a742');
    // Work points, fixtures and storage.
    handStation(mesh);
    popupStation(mesh, -.34, 2.43, 'cleaning', Math.PI);
    popupStation(mesh, 5.83, -2.33, 'assist');
    popupStation(mesh, 6.38, 8.27, 'assist', Math.PI);
    cabinet(mesh, -.1, -5.75, 1.45, .81, .95, '91b7bb');
    mesh.place(-1.12, 0, 6.76, Math.PI, () => {
      cabinet(mesh, 0, 0, 1.62, .78, 1.04);
      mesh.label(0, 1.35, .46, 1.67, .51, 'stock');
      mesh.box(.40, 1.12, 0, .36, .16, .37, '63a9a5');
      mesh.box(.40, 1.27, 0, .39, .025, .38, 'e1efdf');
      mesh.box(-.28, 1.12, 0, .38, .045, .32, 'eaf2e5');
    });
    mesh.place(4.45, 0, 8.73, Math.PI, () => {
      mesh.box(0, 0, 0, 1.54, 2.2, .68, '699c9f');
      mesh.box(0, .75, .337, 1.33, 1.22, .055, '315b66');
      mesh.box(0, 1.21, .36, 1.34, .063, .113, 'b2d3cf');
      mesh.box(0, .12, .342, 1.34, .65, .041, '90b5b8');
      mesh.label(0, 2.27, .32, 1.88, .53, 'store');
    });
    equipment(mesh, 2.92, -4.17);
    mesh.label(5.05, 3.13, -9.28, 2.05, .49, 'equipment');
    wasteBins(mesh);
    mesh.place(-10.6, 0, -2.45, Math.PI / 2, () => mesh.label(0, 1.56, .14, 1.72, .51, 'waste'));
  }

  function wasteBins(mesh) {
    mesh.place(-10.63, 0, -2.20, Math.PI / 2, () => {
      for (const [offset, colour, key] of [[-.46, '54656c', 'general'], [.44, 'cd9654', 'clinical']]) {
        shadow(mesh, offset, 0, .77, .83);
        mesh.box(offset, .04, 0, .69, .83, .61, colour);
        mesh.box(offset, .82, 0, .76, .14, .7, colour);
        mesh.box(offset, .958, .107, .44, .012, .27, '263d42');
        mesh.label(offset, .41, .311, .49, .29, key);
        mesh.box(offset, .09, .34, .20, .045, .20, '769392');
      }
    });
  }

  function equipment(mesh, x, z) {
    shadow(mesh, x, z, .83, .84);
    for (const dx of [-.24, .24]) {
      for (const dz of [-.22, .22]) castor(mesh, x + dx, .016, z + dz);
    }
    mesh.box(x, .18, z, .58, .15, .52, '6e9ba1');
    mesh.box(x, .32, z, .14, 1.12, .15, '8db5bd');
    mesh.box(x, 1.39, z, .74, .50, .28, 'e1f0e7');
    mesh.box(x, 1.46, z + .146, .59, .34, .041, '244552');
    mesh.box(x, 1.60, z + .171, .41, .025, .02, '7eddaa');
    mesh.box(x + .13, 1.67, z + .17, .037, .091, .026, '7eddaa');
  }

  function caution(mesh, x, z) {
    mesh.place(x, 0, z, -.2, () => {
      shadow(mesh, 0, 0, .58, .5);
      for (const dz of [-.13, .13]) {
        mesh.box(0, .02, dz, .50, .069, .13, 'd9a84d');
        mesh.box(0, .08, dz * .72, .42, .65, .049, 'f3c363');
      }
      mesh.label(0, .26, .132, .38, .27, 'sign');
      mesh.box(0, .71, 0, .39, .048, .32, 'd59d40');
    });
  }

  function trolley(mesh, {x, z, yaw}) {
    mesh.place(x, 0, z, yaw, () => {
      shadow(mesh, 0, 0, 1.1, .84, '709690');
      for (const x of [-.47, .47]) {
        for (const z of [-.29, .29]) {
          castor(mesh, x, .012, z);
          mesh.box(x, .17, z, .07, .85, .07, '839fa9');
        }
      }
      for (const h of [.30, .71]) {
        mesh.box(0, h, 0, 1.04, .105, .68, 'a6c1c9');
        for (const dz of [-.31, .31]) mesh.box(0, h + .07, dz, 1.08, .08, .06, 'cadad9');
      }
      mesh.box(0, 1.04, -.29, 1.07, .085, .075, '5c808e');
    });
  }
  function trolleyPosition(progress, player) {
    const step = progress.steps['fire-exit'];
    if (step < 1) return {x: 10.68, z: .25, yaw: .13};
    if (step >= 2) return {x: 9.08, z: 5.78, yaw: Math.PI / 2};
    return {x: player.x + Math.sin(player.yaw) * .98, z: player.z - Math.cos(player.yaw) * .98, yaw: Math.PI - player.yaw};
  }
  function colliders(progress) {
    return [...fixtures,
      ...(progress.steps['fire-exit'] === 1 ? [] : progress.steps['fire-exit'] >= 2 ? [[9.08, 5.78, .7, 1.07]] : [[10.68, .25, 1.07, .68]]),
      [-5.1, 2.9, .61, .42], [7.15, -4.74, .57, .49], [-6.2, -4.82, .52, .48]
    ];
  }

  function props(mesh, progress, player, warning) {
    const steps = progress.steps;
    const wet = steps['wet-floor'];
    if (wet < 4) {
      mesh.ellipse(-2.17, .021, .77, 2.12, 1.45, '72a5b2', 23, 0, .23);
      mesh.ellipse(-2.24, .024, .76, 1.56, .88, '80b9c3', 19, 0, .21);
      mesh.ellipse(-2.48, .027, .56, .60, .11, 'aad8d8', 10);
      mesh.ellipse(-1.87, .027, .98, .42, .08, '9acdd2', 10);
      if (wet === 3) caution(mesh, -2.58, 1.63);
    }
    if (wet < 2) caution(mesh, -5.5, 6.35);
    const cable = steps['trailing-cable'];
    const lead = cable < 2 ?
      [[2.92, -4.19], [3.13, -3.53], [2.30, -2.86], [2.7, -2.39], [3.73, -2.21], [3.99, -2.44], [5.83, -2.3]] :
      [[2.92, -4.19], [2.96, -4.65], [4.32, -4.73], [5.84, -4.73]];
    for (let i = 1; i < lead.length; i++) mesh.line(lead[i - 1][0], .023, lead[i - 1][1], ...lead[i], .063, .035, '3b4851');
    if (warning === 'trailing-cable') mesh.box(2.93, 1.52, -4.0, .37, .13, .027, 'e49e69');
    if (steps['fire-exit'] !== 1) trolley(mesh, trolleyPosition(progress, player));
    if (steps['clinical-waste'] < 1) {
      mesh.box(-10.53, .976, -1.74, .23, .082, .19, 'e1e6d6');
      mesh.box(-10.52, 1.05, -1.75, .09, .011, .10, 'a7796b');
    }
    if (steps['contaminated-surface'] < 3) {
      mesh.box(-.21, 1.034, -5.56, .27, .065, .21, 'e5ecdb');
      mesh.box(-.25, 1.10, -5.566, .096, .012, .105, warning === 'contaminated-surface' ? 'b97f61' : 'a37467');
      mesh.ellipse(.16, 1.031, -5.54, .38, .25, 'b99883', 8, 0, .27);
    }
    const chemicals = steps['chemical-storage'];
    if (chemicals < 2) {
      const level = chemicals === 1 ? 1.27 : 2.2;
      for (let i = 0; i < 3; i++) {
        const x = 4.02 + .34 * i;
        const colour = ['dbb36d', '93b99a', 'a2b3bb'][i];
        mesh.box(x, level, 8.58, .21, .35, .19, colour);
        mesh.box(x, level + .34, 8.58, .107, .075, .11, 'e1e7db');
        mesh.box(x, level + .10, 8.478, .16, .12, .014, 'e7ecdf');
      }
    } else {
      mesh.box(4.45, .77, 8.32, 1.34, 1.23, .10, '80abac');
      mesh.box(4.84, 1.28, 8.261, .15, .065, .055, '345965');
    }
    staff(mesh, -5.1, 2.9, .08, supervisorStyle);
    staff(mesh, -6.2, -4.82, .51, nurseStyle);
    staff(mesh, 7.15, -4.74, -.40, careStyle);
    const visitor = warning === 'wet-floor' ? [-2.75, 2.35] : wet >= 1 ? [-3.85, -1.2] : [-2.9, 2.94];
    staff(mesh, ...visitor, 2.5, visitorStyle);
  }

  function actors(mesh, progress, player, thirdPerson, walk) {
    if (progress.steps['fire-exit'] === 1) trolley(mesh, trolleyPosition(progress, player));
    if (!thirdPerson) return;
    const surface = progress.steps['contaminated-surface'];
    staff(mesh, player.x, player.z, Math.PI - player.yaw, {...traineeStyle, role: surface > 0 && surface < 4 ? 'apron' : undefined}, walk);
    if (progress.steps['wet-floor'] === 2) {
      mesh.place(player.x, .95, player.z, Math.PI - player.yaw, () => {
        mesh.box(.42, 0, .29, .28, .45, .095, 'f1c15c');
        mesh.label(.42, .10, .344, .26, .18, 'sign');
      });
    }
  }

  return {labels, base, props, actors, colliders};
})();
