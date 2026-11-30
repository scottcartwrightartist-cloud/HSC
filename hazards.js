'use strict';

const HazardHunter = {
  id: 'hazard-hunter',
  title: 'Hazard Hunter',
  start: {x: -5.3, z: 4.82, yaw: .13, pitch: -.07},
  tutorial: [
    {point: 'supervisor', action: 'Meet your supervisor', objective: 'Speak to Morgan, your supervisor.', xp: 15},
    {point: 'sink', action: 'Practise handwashing', objective: 'Find the handwashing sink and wash your hands.', xp: 35}
  ],
  points: {
    supervisor: {x: -5.1, z: 2.9, height: 2.25, range: 2.55},
    sink: {x: -8.65, z: 7.48, height: 1.57},
    ppe: {x: -7.8, z: 8.44, height: 1.72},
    spill: {x: -2.2, z: .75, height: .35, range: 2.15},
    signs: {x: -5.5, z: 6.35, height: 1.08},
    cleaningBell: {x: -.35, z: 1.95, height: 1.36},
    cable: {x: 2.85, z: -2.55, height: .35},
    maintenance: {x: 5.65, z: -1.75, height: 1.38},
    exit: {x: 10.38, z: .3, height: 1.44},
    trolley: {x: 10.24, z: .12, height: 1.2},
    bay: {x: 9.08, z: 5.78, height: .43, range: 1.55},
    waste: {x: -9.55, z: -1.4, height: 1.13},
    surface: {x: -.1, z: -5.28, height: 1.32},
    products: {x: -1.12, z: 5.88, height: 1.43},
    cupboard: {x: 4.45, z: 7.96, height: 1.55},
    chemBell: {x: 6.38, z: 7.72, height: 1.39}
  },
  badges: [
    {id: 'first-steps', name: 'First steps', symbol: '✦', count: 0, description: 'Complete your first-shift induction.'},
    {id: 'safe-practice', name: 'Safe practice', symbol: '✚', count: 3, description: 'Resolve three hazards.'},
    {id: 'ward-ready', name: 'Ward ready', symbol: '✓', count: 6, description: 'Resolve all six hazards.'}
  ],
  hazards: [
    {
      id: 'wet-floor', name: 'Wet floor', zone: 'Central walkway', icon: '◈', point: 'spill',
      why: 'Water makes the floor slippery. A fall could injure a patient, visitor or colleague.',
      term: 'Slip hazard', recap: 'Keep people away, put out a warning sign and arrange cleaning.',
      steps: [
        {point: 'spill', action: 'Keep people away', objective: 'Keep people away from the spill.', xp: 25,
          prompt: 'A visitor is heading towards the spill. What do you do first?',
          options: [
            ['Guide them around the spill', true],
            ['Let them walk through it slowly', false, 'The visitor stops at the wet patch. Even slow steps can slip. Guide them around on dry ground.']
          ], feedback: 'The visitor takes the dry route.'},
        {point: 'signs', action: 'Pick up a wet floor sign', objective: 'Collect a wet floor sign from the stand by the sink.', xp: 0,
          feedback: 'Sign collected. Carry it back to the spill.'},
        {point: 'spill', action: 'Place the warning sign', objective: 'Place the warning sign beside the spill.', xp: 35,
          feedback: 'The sign warns people before they reach the water.'},
        {point: 'cleaningBell', action: 'Request cleaning', objective: 'Use the nearby call point to request cleaning.', xp: 40,
          feedback: 'The cleaning team has dried the floor and taken away the sign.'}
      ]
    },
    {
      id: 'trailing-cable', name: 'Trailing cable', zone: 'Equipment bay', icon: 'ϟ', point: 'cable',
      why: 'A cable across the route can trip someone. Pulling it could also disconnect medical equipment.',
      term: 'Trip hazard', recap: 'Warn others, keep equipment connected and ask staff to make the route safe.',
      steps: [
        {point: 'cable', action: 'Protect the walkway', objective: 'Keep people away from the trailing cable.', xp: 25,
          prompt: 'The lead is attached to ward equipment. How do you make the route safe while you get help?',
          options: [
            ['Unplug the lead and tuck it away', false, 'The monitor gives a simulated power warning. Clinical staff must check before equipment is disconnected.'],
            ['Warn people and guide them around', true]
          ], feedback: 'People have a clear way around the cable.'},
        {point: 'maintenance', action: 'Ask staff to secure the cable', objective: 'Use the equipment bay call point to report the cable.', xp: 35,
          feedback: 'Ward staff checked the equipment and secured the lead along the wall.'},
        {point: 'cable', action: 'Check the route is clear', objective: 'Return to check that the cable is clear of the route.', xp: 40,
          feedback: 'The equipment is still connected and the walkway is clear.'}
      ]
    },
    {
      id: 'fire-exit', name: 'Blocked fire exit', zone: 'Fire exit corridor', icon: '▥', point: 'exit',
      why: 'An obstructed escape route slows people down in a fire. People using wheelchairs need room to pass.',
      term: 'Escape route', recap: 'Keep escape routes clear and use the marked parking bay for trolleys.',
      steps: [
        {point: 'trolley', action: 'Take hold of the empty trolley', objective: 'Take hold of the empty trolley in front of the exit.', xp: 0,
          feedback: 'Push the trolley to the yellow parking bay beside the corridor.'},
        {point: 'bay', action: 'Park the trolley and apply the brake', objective: 'Park the trolley in the marked bay and apply its brake.', xp: 60, standClear: {x: 9.08, z: 6.72},
          feedback: 'The trolley is parked and the brake is on.'},
        {point: 'exit', action: 'Check the escape route', objective: 'Return to the fire exit and check the full route.', xp: 40,
          feedback: 'There is now room for patients, staff and visitors to leave safely.'}
      ]
    },
    {
      id: 'clinical-waste', name: 'Clinical waste in the wrong bin', zone: 'Waste station', icon: '⊞', point: 'waste',
      why: 'A used dressing in general waste can spread infection. Cleaning staff and waste handlers could be exposed.',
      term: 'Waste segregation', recap: 'Report wrongly sorted waste and follow the ward’s disposal procedure.',
      steps: [
        {point: 'waste', action: 'Deal with the used dressing', objective: 'Decide how to deal with the wrongly sorted dressing.', xp: 55,
          prompt: 'A used dressing is visible in the general waste bin. How should a trainee respond?',
          options: [
            ['Keep others away and report it', true],
            ['Reach in and move it with bare hands', false, 'The simulation stops before contact. Reaching into waste can expose you to germs or hidden sharp items.']
          ], feedback: 'Trained staff followed the local waste procedure and replaced the bin liner.'},
        {point: 'sink', action: 'Wash your hands', objective: 'Wash your hands after dealing with the waste area.', xp: 45,
          feedback: 'Handwashing helps stop germs spreading to the next person or surface.'}
      ]
    },
    {
      id: 'contaminated-surface', name: 'Contaminated surface', zone: 'Patient bays', icon: '✳', point: 'surface',
      why: 'A used dressing has left this table contaminated. A patient or worker could pick up germs by touching it.',
      term: 'Cross-contamination', recap: 'Use the ward’s approved product and follow instructions for PPE and handwashing.',
      steps: [
        {point: 'ppe', action: 'Put on an apron and gloves', objective: 'Collect the apron and gloves specified for this task from the PPE station.', xp: 20,
          feedback: 'An apron and gloves help protect you while cleaning this table.'},
        {point: 'products', action: 'Check the cleaning instructions', objective: 'Check the ward’s cleaning procedure at the supplies station.', xp: 15,
          feedback: 'Use the approved surface wipe. Keep the surface wet for the time on the label.'},
        {point: 'surface', action: 'Clean the table', objective: 'Return to the table and use the approved cleaning method.', xp: 40,
          prompt: 'How will you clean this table?',
          options: [
            ['Wipe it with a dry paper towel', false, 'A simulated inspection still shows contamination. Use the approved product and follow its contact time.'],
            ['Use the approved wipe and follow its contact time', true]
          ], feedback: 'The table has been cleaned. Dispose of the used PPE at the waste station.'},
        {point: 'waste', action: 'Remove and dispose of used PPE', objective: 'Remove your gloves and apron at the waste station. Follow the local disposal guide.', xp: 10,
          feedback: 'The used PPE has been disposed of. Wash your hands next.'},
        {point: 'sink', action: 'Wash your hands', objective: 'Wash your hands after removing your PPE.', xp: 15,
          feedback: 'The cleaned table can be used again.'}
      ]
    },
    {
      id: 'chemical-storage', name: 'Unsafe chemical storage', zone: 'Cleaning store', icon: '▤', point: 'cupboard',
      why: 'Cleaning products left out can spill or be taken by mistake. They could harm patients, visitors or staff.',
      term: 'COSHH · Control of Substances Hazardous to Health', recap: 'Tell a supervisor and keep products in labelled containers in secure storage.',
      steps: [
        {point: 'chemBell', action: 'Tell your supervisor', objective: 'Use the cleaning store call point to tell your supervisor.', xp: 45,
          feedback: 'Your supervisor checks the labels and moves the bottles into the cupboard.'},
        {point: 'cupboard', action: 'Check and secure the cupboard', objective: 'Return to check that the products are stored securely.', xp: 55,
          prompt: 'The bottles are in the assigned cupboard. What should you check?',
          options: [
            ['Labels are clear and the cupboard is secure', true],
            ['The cupboard is left open for easy access', false, 'A visitor could still reach the bottles. Store the products in their labelled containers and secure the cupboard.']
          ], feedback: 'The bottles are labelled and the cupboard is locked.'}
      ]
    }
  ]
};
