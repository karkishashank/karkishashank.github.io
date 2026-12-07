// "Where I have been" map of the United States. Data lives in js/places.js.
// Uses D3 + TopoJSON boundary files from us-atlas (loaded from jsDelivr).
(() => {
  const root = document.getElementById('places-map');
  if (!root || !window.d3 || !window.topojson || !window.PLACES) return;

  const P = window.PLACES;
  const SRC = window.PLACES_SRC || { us: 'https://cdn.jsdelivr.net/npm/us-atlas@3/states-albers-10m.json' };

  const svgWrap = root.querySelector('.map-canvas');
  const tip = root.querySelector('.map-tip');
  const caption = root.querySelector('.map-stats');
  const W = 975, H = 610;

  const svg = d3.select(svgWrap).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', 'Map of the United States showing the states and national parks I have visited');

  const showTip = (event, html) => {
    const box = svgWrap.getBoundingClientRect();
    tip.innerHTML = html;
    tip.hidden = false;
    let x = event.clientX - box.left + 14, y = event.clientY - box.top + 14;
    if (x + tip.offsetWidth > box.width) x -= tip.offsetWidth + 28;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  };
  const hideTip = () => { tip.hidden = true; };

  const tree = (s) => `M0,${-s} L${s * 0.85},${s * 0.6} L${-s * 0.85},${s * 0.6} Z`;

  const ABBR = { Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO', Connecticut: 'CT', Delaware: 'DE',
    'District of Columbia': 'DC', Florida: 'FL', Georgia: 'GA', Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA', Kansas: 'KS',
    Kentucky: 'KY', Louisiana: 'LA', Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN', Mississippi: 'MS',
    Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY',
    'North Carolina': 'NC', 'North Dakota': 'ND', Ohio: 'OH', Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI',
    'South Carolina': 'SC', 'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT', Virginia: 'VA', Washington: 'WA',
    'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY' };

  // Nudges for labels whose centroid is awkward
  const NUDGE = { Michigan: [10, 22], Florida: [10, 6], Louisiana: [-10, 0], Kentucky: [2, 10], 'West Virginia': [-6, -8], Virginia: [14, 8],
    Idaho: [-8, 12], California: [-8, 0], Hawaii: [10, 4], Tennessee: [-12, 0], 'North Carolina': [14, 0] };
  // Small north-eastern states get a label off the coast with a leader line
  const CALLOUT = { 'New Hampshire': 140, Massachusetts: 164, 'Rhode Island': 186, Connecticut: 208, 'New Jersey': 232, Delaware: 254,
    Maryland: 276, 'District of Columbia': 298 };
  const CALLOUT_X = 944;

  // Labels for visited parks: [dx, dy, anchor]
  const PARK_LABEL = { Yellowstone: [12, -2, 'start'], 'Grand Teton': [0, 20, 'middle'], 'Grand Canyon': [0, -13, 'middle'],
    'Rocky Mountain': [0, -13, 'middle'], 'Great Smoky Mountains': [0, 22, 'middle'], Shenandoah: [10, 20, 'start'],
    'New River Gorge': [-10, 16, 'end'] };

  const visitedStates = new Set([...P.states, ...(P.extra || [])]);
  const parksVisited = P.parks.filter(p => p.visited);
  caption.innerHTML = `<strong>${P.states.length}</strong> states and <strong>${parksVisited.length}</strong> of ${P.parks.length + 2} national parks so far`;

  d3.json(SRC.us).then(us => {
    const states = topojson.feature(us, us.objects.states).features;
    const path = d3.geoPath(); // file is pre-projected
    const proj = d3.geoAlbersUsa().scale(1300).translate([487.5, 305]);

    svg.append('g').selectAll('path').data(states).join('path')
      .attr('d', path)
      .attr('class', d => visitedStates.has(d.properties.name) ? 'state visited' : 'state')
      .on('mousemove', (e, d) => showTip(e, `<strong>${d.properties.name}</strong>${visitedStates.has(d.properties.name) ? '' : '<br><span>Not yet</span>'}`))
      .on('mouseleave', hideTip);

    svg.append('path').attr('class', 'state-borders')
      .attr('d', path(topojson.mesh(us, us.objects.states, (a, b) => a !== b)));

    // State labels
    const labels = svg.append('g').attr('class', 'state-labels');
    states.forEach(s => {
      const name = s.properties.name, ab = ABBR[name];
      if (!ab) return;
      const [cx, cy] = path.centroid(s);
      const cls = visitedStates.has(name) ? 'state-label visited' : 'state-label';
      if (CALLOUT[name] !== undefined) {
        const y = CALLOUT[name];
        labels.append('path').attr('class', 'leader').attr('d', `M${cx},${cy} L${CALLOUT_X - 6},${y - 4}`);
        labels.append('text').attr('class', cls).attr('x', CALLOUT_X).attr('y', y).attr('text-anchor', 'start').text(ab);
      } else {
        const [dx, dy] = NUDGE[name] || [0, 0];
        labels.append('text').attr('class', cls).attr('x', cx + dx).attr('y', cy + dy + 4).attr('text-anchor', 'middle').text(ab);
      }
    });

    // National parks I have visited, with names
    const parks = P.parks.filter(p => p.visited).map(p => ({ ...p, xy: proj(p.at) })).filter(p => p.xy);

    svg.append('g').selectAll('path').data(parks).join('path')
      .attr('class', d => d.visited ? 'park visited' : 'park')
      .attr('transform', d => `translate(${d.xy[0]},${d.xy[1]})`)
      .attr('d', d => tree(d.visited ? 9 : 5))
      .on('mousemove', (e, d) => showTip(e, `<strong>${d.name} National Park</strong><br><span>${d.visited ? 'Visited' : 'On the list'}</span>`))
      .on('mouseleave', hideTip);

    svg.append('g').selectAll('text').data(parks).join('text')
      .attr('class', 'park-label')
      .attr('x', d => d.xy[0] + (PARK_LABEL[d.name] || [12, 4])[0])
      .attr('y', d => d.xy[1] + (PARK_LABEL[d.name] || [12, 4])[1])
      .attr('text-anchor', d => (PARK_LABEL[d.name] || [0, 0, 'start'])[2])
      .text(d => d.name);
  }).catch(() => svgWrap.insertAdjacentHTML('beforeend', '<p class="muted">The map could not load.</p>'));
})();
