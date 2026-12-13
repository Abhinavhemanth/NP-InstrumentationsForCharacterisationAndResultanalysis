/* instrument-data.js
   Single source of truth for the Instrument Library, the Home page and the reusable viewer (viewer/instrument.html?id=...).

   To add an instrument:
   1. Append an object to INSTRUMENTS (id, cat, name, full, short, purpose, workflow ...).
   2. If a 3D model exists, register a builder in models.js or models-extra.js (REG) and set has3D:true.
      If not, set has3D:false and fill about / steps / parts / res: the viewer then shows a "model coming soon" panel.

   Fields
     short    one or two lines for library cards / viewer header
     purpose  main characterisation application
     workflow array of [step title, explanation] for the "Analysis Workflow" section (typical steps, not a manual)
     about / steps / parts / res   only needed when has3D is false (3D instruments take these from models.js) */

const CATEGORIES = [
  { id: 'em',      name: 'Electron Microscopy' },
  { id: 'spm',     name: 'Scanning Probe Microscopy' },
  { id: 'xrd',     name: 'X-ray Diffraction and Crystallography' },
  { id: 'vib',     name: 'Molecular and Vibrational Spectroscopy' },
  { id: 'opt',     name: 'Optical Spectroscopy' },
  { id: 'size',    name: 'Particle Sizing and Colloidal Analysis' },
  { id: 'thermal', name: 'Thermal Analysis' },
  { id: 'bet',     name: 'Surface Area and Porosity Analysis' },
  { id: 'mag',     name: 'Magnetic Characterization' },
  { id: 'surf',    name: 'Surface and Interaction Analysis' }
];

/* Home page: which techniques answer which question about a nanomaterial */
const PROPERTY_MAP = [
  { k: 'morph',   icon: 'i-morph',   title: 'Morphology and surface structure', text: 'Shape, texture and surface features of particles.', ids: ['sem', 'tem', 'afm', 'stm'] },
  { k: 'size',    icon: 'i-size',    title: 'Particle size and distribution',   text: 'How big the particles are and how uniform.',        ids: ['tem', 'sem', 'dls', 'xrd'] },
  { k: 'crystal', icon: 'i-crystal', title: 'Crystal structure',                text: 'Phase, lattice and crystallite size.',              ids: ['xrd', 'tem'] },
  { k: 'comp',    icon: 'i-comp',    title: 'Chemical composition',             text: 'Which elements and molecules are present.',         ids: ['stem', 'ftir', 'nmr'] },
  { k: 'optical', icon: 'i-optical', title: 'Optical properties',               text: 'Absorption, emission and local optical response.',  ids: ['uv', 'pl', 'snom', 'spr'] },
  { k: 'thermal', icon: 'i-thermal', title: 'Thermal behaviour',                text: 'Stability, transitions and heat transport.',        ids: ['tga', 'dsc', 'dta', 'sthm'] },
  { k: 'pore',    icon: 'i-pore',    title: 'Surface area and porosity',        text: 'Available surface, pore volume and pore size.',     ids: ['bet'] },
  { k: 'mag',     icon: 'i-mag',     title: 'Magnetic properties',              text: 'Type and strength of magnetism.',                   ids: ['vsm', 'msus'] }
];

const INSTRUMENTS = [
  /* ---------------- Electron microscopy ---------------- */
  { id: 'sem', cat: 'em', name: 'SEM', full: 'Scanning Electron Microscope', has3D: true,
    short: 'Scans a focused electron beam over a sample and builds an image from the electrons that come back.',
    purpose: 'Surface morphology, particle shape and size, agglomeration',
    workflow: [
      ['Sample preparation', 'Disperse the powder, drop-cast it on a stub or carbon tape and dry it. Non-conductive samples are usually coated with a thin metal layer.'],
      ['Instrument setup', 'Load the stub, pump down, then choose accelerating voltage, spot size and working distance.'],
      ['Beam–sample interaction', 'The focused beam scans the surface and knocks out secondary electrons and backscatters others.'],
      ['Signal collection', 'The secondary-electron detector shows topography; the backscattered detector shows composition contrast.'],
      ['Image acquisition', 'Focus, correct astigmatism and record images at several magnifications and in several areas.'],
      ['Particle measurement', 'Calibrate with the scale bar and measure 100 or more particles (for example in ImageJ) to build a size histogram.'],
      ['Interpretation and reporting', 'Report mean size ± standard deviation, shape and aggregation, and state the voltage and magnification used.']] },
  { id: 'tem', cat: 'em', name: 'TEM', full: 'Transmission Electron Microscope', has3D: true,
    short: 'Passes high-energy electrons through an ultra-thin sample and magnifies the transmitted beam.',
    purpose: 'Particle size and shape down to atomic scale, crystal structure',
    workflow: [
      ['Grid preparation', 'Dilute the dispersion, drop it on a carbon-coated copper grid and let it dry completely.'],
      ['Loading', 'Insert the grid in the specimen holder, load it through the airlock and wait for the vacuum to recover.'],
      ['Alignment', 'Choose the voltage, centre the beam and focus the image.'],
      ['Imaging', 'Record bright-field images at several magnifications; use high-resolution mode to see lattice fringes.'],
      ['Diffraction', 'Switch to diffraction mode (SAED) to record spots or rings from the same area.'],
      ['Measurement', 'Measure particle sizes, fringe spacings and ring radii; index the rings.'],
      ['Interpretation and reporting', 'Report size distribution and crystal structure, and compare spacings with reference values.']] },
  { id: 'stem', cat: 'em', name: 'STEM', full: 'Scanning Transmission Electron Microscope', has3D: true,
    short: 'Scans a very small electron probe across a thin sample while detectors record the scattered electrons.',
    purpose: 'Atomic-scale Z-contrast imaging, elemental maps, core–shell structure',
    workflow: [
      ['Sample preparation', 'Prepare a thin, clean sample on a grid; cleaning (for example plasma) reduces contamination under the beam.'],
      ['Loading and alignment', 'Load the holder, align the column and correct aberrations if a corrector is fitted.'],
      ['Probe settings', 'Select voltage, probe size and convergence angle for the information needed.'],
      ['Detector choice', 'Use the HAADF detector for Z-contrast, bright field for structure, EDS or EELS for composition.'],
      ['Scanning', 'Acquire the image or map; short scans limit beam damage and drift.'],
      ['Processing', 'Correct drift, subtract background, quantify elements in spectra.'],
      ['Interpretation and reporting', 'Link brightness and element maps to the particle structure (core, shell, alloy).']] },
  /* ---------------- Scanning probe microscopy ---------------- */
  { id: 'afm', cat: 'spm', name: 'AFM', full: 'Atomic Force Microscope', has3D: true,
    short: 'Feels a surface with a sharp tip on a flexible cantilever and tracks its bending with a laser.',
    purpose: 'Three-dimensional topography, particle height and roughness',
    workflow: [
      ['Substrate and sample', 'Deposit a dilute dispersion on a flat substrate such as mica or silicon and dry it.'],
      ['Probe and mode', 'Mount a suitable cantilever and choose a mode (tapping mode is common for particles).'],
      ['Laser alignment', 'Align the laser on the cantilever and the spot on the photodetector; find the resonance frequency.'],
      ['Engage', 'Bring the tip to the surface at a chosen set-point.'],
      ['Scan', 'Choose scan size, rate and gains, and record height and phase images.'],
      ['Image processing', 'Flatten and plane-fit the image, then draw line profiles.'],
      ['Interpretation and reporting', 'Use particle height as diameter, report roughness, and note tip-broadening in lateral sizes.']] },
  { id: 'stm', cat: 'spm', name: 'STM', full: 'Scanning Tunnelling Microscope', has3D: true,
    short: 'Measures the tunnelling current between a sharp metal tip and a conducting surface.',
    purpose: 'Atomic-scale surface structure and electronic properties of conducting samples',
    workflow: [
      ['Substrate and sample', 'Use a clean, flat conductor (for example graphite or gold); deposit the sample and keep the surface clean, often in vacuum.'],
      ['Tip preparation', 'Prepare a sharp metal tip (etched or cut) and mount it.'],
      ['Approach', 'Set bias voltage and current set-point and bring the tip to tunnelling distance.'],
      ['Scanning', 'Scan in constant-current mode; the feedback moves Z to hold the current.'],
      ['Spectroscopy (optional)', 'Record current–voltage curves at selected points for electronic structure.'],
      ['Processing', 'Correct drift and plane tilt, then measure spacings and heights.'],
      ['Interpretation and reporting', 'Relate the image to atoms or particles, remembering that contrast mixes geometry and electronic structure.']] },
  { id: 'snom', cat: 'spm', name: 'SNOM', full: 'Scanning Near-field Optical Microscope', has3D: true,
    short: 'Scans an optical probe with a tiny aperture just above the sample to image light below the diffraction limit.',
    purpose: 'Local optical response and plasmonic hotspots at sub-wavelength resolution',
    workflow: [
      ['Sample preparation', 'Place the particles on a flat, usually transparent substrate.'],
      ['Probe mounting', 'Mount the aperture probe and couple the laser into the fibre.'],
      ['Approach', 'Use the tuning-fork (shear-force) feedback to bring the tip a few nanometres above the sample.'],
      ['Scanning', 'Scan and record topography and optical signal at the same time.'],
      ['Processing', 'Compare the two maps and check that the optical image is not just topography.'],
      ['Interpretation and reporting', 'Identify hotspots and relate them to particle shape, gaps and wavelength.']] },
  { id: 'sicm', cat: 'spm', name: 'SICM', full: 'Scanning Ion Conductance Microscope', has3D: true,
    short: 'Scans a liquid-filled glass nanopipette and senses the surface from the change in ion current.',
    purpose: 'Non-contact topography of soft and living samples in liquid',
    workflow: [
      ['Sample in liquid', 'Place the sample in a dish with electrolyte and add the reference electrode.'],
      ['Pipette preparation', 'Pull a nanopipette, fill it with electrolyte and insert the Ag/AgCl electrode.'],
      ['Baseline current', 'Apply the voltage and check that the current through the open pipette is stable.'],
      ['Approach', 'Lower the pipette until the current falls by the set-point (a few per cent).'],
      ['Scanning', 'Scan, retracting and approaching at each point, and record the height.'],
      ['Processing', 'Assemble the heights into a topography image.'],
      ['Interpretation and reporting', 'Describe the soft surface without contact damage; note resolution is limited by pipette size.']] },
  { id: 'sthm', cat: 'spm', name: 'SThM', full: 'Scanning Thermal Microscope', has3D: true,
    short: 'Scans a heated nano-probe and measures how fast heat flows from the tip into the sample.',
    purpose: 'Local thermal conductivity and temperature maps',
    workflow: [
      ['Sample preparation', 'Use a flat sample so thermal contrast is not caused by topography.'],
      ['Probe and bridge', 'Mount the thermal probe and balance the Wheatstone bridge.'],
      ['Contact', 'Engage the heated probe on the surface with a steady force.'],
      ['Scanning', 'Scan and record topography and thermal signal together.'],
      ['Calibration', 'Measure reference samples of known conductivity to relate signal to thermal conductivity.'],
      ['Interpretation and reporting', 'Compare thermal and topography maps; report contrast between regions rather than absolute values unless calibrated.']] },
  /* ---------------- X-ray diffraction ---------------- */
  { id: 'xrd', cat: 'xrd', name: 'XRD', full: 'X-ray Diffractometer', has3D: true,
    short: 'Diffracts X-rays from the crystal planes of a powder or film and records intensity versus angle.',
    purpose: 'Crystal phase, lattice parameters and crystallite size',
    workflow: [
      ['Sample preparation', 'Grind the powder finely and level it in the sample holder.'],
      ['Instrument setup', 'Choose the X-ray source (often Cu Kα), voltage, current and slits.'],
      ['Scan settings', 'Set the 2θ range, step size and time per step.'],
      ['Data acquisition', 'Run the scan and record intensity versus 2θ.'],
      ['Peak identification', 'Find the peak positions and match them with a reference database.'],
      ['Phase analysis', 'Assign (hkl) indices and calculate lattice parameters.'],
      ['Crystallite size', 'Apply the Scherrer equation to peak widths after correcting for instrument broadening, where appropriate.']] },
  /* ---------------- Molecular and vibrational spectroscopy ---------------- */
  { id: 'ftir', cat: 'vib', name: 'FTIR', full: 'Fourier Transform Infrared Spectrometer', has3D: true,
    short: 'Measures which infrared frequencies a sample absorbs, using an interferometer and a Fourier transform.',
    purpose: 'Functional groups and surface chemistry, such as capping agents',
    workflow: [
      ['Background collection', 'Record a background spectrum (clean ATR crystal or empty beam) to remove air and instrument signals.'],
      ['Sample preparation', 'Place the dry powder on the ATR crystal and press it, or prepare a KBr pellet.'],
      ['Sample measurement', 'Record the spectrum, averaging several scans for a good signal.'],
      ['Spectrum processing', 'Correct the baseline and, for ATR, apply the ATR correction.'],
      ['Peak assignment', 'Assign each band to a bond vibration using correlation tables.'],
      ['Functional-group interpretation', 'Compare with the pure capping agent: shifts or missing bands suggest binding to the particle surface.']] },
  { id: 'nmr', cat: 'vib', name: 'NMR', full: 'Nuclear Magnetic Resonance Spectroscopy', has3D: true,
    short: 'Detects radio-frequency signals from atomic nuclei in a strong magnetic field.',
    purpose: 'Molecular structure and ligand binding at nanoparticle surfaces',
    about: [
      ['Principle', 'Nuclei with spin (such as ¹H and ¹³C) in a strong magnetic field absorb radio waves at a frequency that depends on their chemical environment.'],
      ['What it tells you', 'Structure and purity of molecules; for nanoparticles, which ligands are present and whether they are bound to the surface.'],
      ['Limits', 'Low sensitivity. Metal or magnetic particles broaden the signals. Solution NMR needs the sample dissolved in a deuterated solvent.']],
    steps: ['Nuclei align in the strong field of the magnet.', 'A radio-frequency pulse excites the nuclei.', 'The coil detects the decaying signal (FID) as the nuclei relax.', 'A Fourier transform turns the signal into a spectrum of chemical shifts.'],
    parts: [['Superconducting magnet', 'Provides the strong, stable magnetic field.'], ['Probe', 'Holds the sample tube and contains the radio-frequency coil.'], ['RF transmitter and receiver', 'Sends the pulses and detects the weak signal.'], ['Shim coils', 'Fine-tune the field so it is uniform across the sample.'], ['Console and computer', 'Controls the pulse sequence and performs the Fourier transform.']],
    workflow: [
      ['Sample preparation', 'Dissolve or disperse the sample in a deuterated solvent and fill the NMR tube.'],
      ['Lock and shim', 'Insert the tube, lock on the solvent signal and shim the field for sharp lines.'],
      ['Tune the probe', 'Tune and match the probe to the nucleus being measured.'],
      ['Acquire', 'Run the pulse sequence and accumulate scans to improve the signal.'],
      ['Process', 'Apply Fourier transform, phase and baseline correction.'],
      ['Assign and interpret', 'Reference the chemical shift scale, integrate the peaks and assign them; broad peaks can indicate ligands bound to a particle.']],
    res: { what: 'An NMR spectrum plots signal intensity against chemical shift.', items: [
      ['Axes', 'x: chemical shift δ in ppm (usually drawn high to low); y: signal intensity.'],
      ['How to interpret', 'Peak position shows the chemical environment, peak area (integral) is proportional to the number of nuclei, and splitting patterns show neighbouring nuclei.'],
      ['Watch out for', 'Residual solvent and water peaks, and line broadening from paramagnetic or metallic particles.']] } },
  /* ---------------- Optical spectroscopy ---------------- */
  { id: 'uv', cat: 'opt', name: 'UV-Vis', full: 'UV-Visible Spectrophotometer', has3D: true,
    short: 'Measures how much ultraviolet and visible light a sample absorbs at each wavelength.',
    purpose: 'Plasmon bands, band gap and a first check that particles have formed',
    workflow: [
      ['Baseline', 'Fill a cuvette with the pure solvent and record the baseline (blank).'],
      ['Sample preparation', 'Dilute the dispersion so the absorbance stays in a reliable range.'],
      ['Measurement', 'Scan the wavelength range, for example 200–800 nm.'],
      ['Check and correct', 'Confirm the absorbance is not saturated and subtract the baseline.'],
      ['Peak analysis', 'Read the peak wavelength (λmax) and its width.'],
      ['Interpretation and reporting', 'Relate the plasmon peak to particle size or aggregation, or use a Tauc plot for the band gap of semiconductors.']] },
  { id: 'pl', cat: 'opt', name: 'PL', full: 'Photoluminescence Spectroscopy', has3D: true,
    short: 'Excites a sample with light and records the light it emits at longer wavelengths.',
    purpose: 'Emission colour, defects and band-gap-related emission of luminescent materials',
    about: [
      ['Principle', 'A photon excites an electron; when it returns it can emit a photon of lower energy. The emission spectrum is recorded.'],
      ['What it tells you', 'Emission wavelength (related to band gap and particle size in quantum dots), intensity (defects, quenching) and, with time-resolved set-ups, lifetimes.'],
      ['Limits', 'Only luminescent materials give a signal. Quenching, reabsorption and concentrated samples distort the spectrum.']],
    steps: ['A lamp or laser provides the excitation light.', 'An excitation monochromator selects the wavelength.', 'The sample absorbs light and emits at longer wavelengths.', 'An emission monochromator and detector record the intensity versus wavelength.'],
    parts: [['Light source', 'Xenon lamp or laser that excites the sample.'], ['Excitation monochromator', 'Selects the excitation wavelength.'], ['Sample holder', 'Holds the cuvette or solid sample, usually with the detector at 90°.'], ['Emission monochromator', 'Selects each emission wavelength in turn.'], ['Detector', 'Photomultiplier or CCD that measures the emitted light.']],
    workflow: [
      ['Sample preparation', 'Prepare a dilute dispersion so the sample does not reabsorb its own light.'],
      ['Choose excitation', 'Measure the absorption spectrum and pick an excitation wavelength where the sample absorbs.'],
      ['Set slits', 'Set slit widths for a balance between signal and resolution.'],
      ['Record emission', 'Scan the emission wavelengths and record the spectrum.'],
      ['Background correction', 'Subtract the solvent or blank spectrum and avoid mistaking scattered excitation light for emission.'],
      ['Interpret', 'Report peak position and width, compare with a standard for quantum yield if needed, and relate defect or band-edge emission to structure.']],
    res: { what: 'A PL spectrum plots emitted intensity against emission wavelength.', items: [
      ['Axes', 'x: emission wavelength (nm); y: intensity (arbitrary units or counts).'],
      ['How to interpret', 'The peak position gives the emission colour; a narrower peak suggests a more uniform size; extra low-energy bands often come from defects.'],
      ['Watch out for', 'Scattered excitation light, Raman peaks of the solvent, and inner-filter effects in concentrated samples.']] } },
  /* ---------------- Particle sizing ---------------- */
  { id: 'dls', cat: 'size', name: 'DLS', full: 'Dynamic Light Scattering Instrument', has3D: true,
    short: 'Analyses flickering of scattered laser light caused by Brownian motion of particles in liquid.',
    purpose: 'Hydrodynamic size, size distribution and stability of colloids',
    workflow: [
      ['Sample preparation', 'Dilute the dispersion and filter it so no dust is present; fill a clean cuvette.'],
      ['Settings', 'Set the temperature and enter the solvent viscosity and refractive index.'],
      ['Measurement', 'Equilibrate, then record several runs.'],
      ['Correlation function', 'Check that the correlation curve is smooth and decays cleanly to the baseline.'],
      ['Size distribution', 'Read the Z-average, polydispersity index and the intensity distribution; compare with number and volume distributions.'],
      ['Interpretation and reporting', 'Report hydrodynamic size, PDI and any aggregate peaks, and note that it is larger than the core size seen by TEM.']] },
  /* ---------------- Thermal analysis ---------------- */
  { id: 'tga', cat: 'thermal', name: 'TGA', full: 'Thermogravimetric Analyzer', has3D: true,
    short: 'Records how a sample’s mass changes as it is heated in a controlled atmosphere.',
    purpose: 'Thermal stability, composition and organic coating content',
    about: [
      ['Principle', 'A sensitive balance weighs the sample while a furnace heats it. Mass loss or gain shows evaporation, decomposition or oxidation.'],
      ['What it tells you', 'Moisture and solvent content, decomposition temperatures, organic capping-agent content (mass lost) and inorganic residue.'],
      ['Limits', 'Overlapping steps can be hard to separate, and it does not say which compound was lost unless coupled to another instrument.']],
    steps: ['The sample sits in a pan on the microbalance.', 'The furnace heats it at a set rate under nitrogen or air.', 'The balance records the mass continuously.', 'Mass versus temperature (and its derivative) shows each loss step.'],
    parts: [['Microbalance', 'Measures very small mass changes.'], ['Furnace', 'Heats the sample to the programmed temperature.'], ['Sample pan (crucible)', 'Holds a few milligrams of sample.'], ['Purge gas system', 'Supplies nitrogen or air around the sample.'], ['Thermocouple', 'Measures the sample temperature.'], ['Computer', 'Controls the program and records mass versus temperature.']],
    workflow: [
      ['Tare the pan', 'Weigh the empty pan on the balance.'],
      ['Load the sample', 'Add a few milligrams of dry, well-spread sample.'],
      ['Set the program', 'Choose the temperature range, heating rate and gas (nitrogen or air).'],
      ['Run', 'Heat the sample and record the mass.'],
      ['Process', 'Plot mass (%) against temperature and its derivative (DTG) to locate each step.'],
      ['Interpret', 'Assign each loss step (moisture, organic coating, decomposition) and quantify the residue.']],
    res: { what: 'A TGA curve plots remaining mass against temperature.', items: [
      ['Axes', 'x: temperature (°C); y: mass (% of the starting mass). A second curve (DTG) shows the rate of mass change.'],
      ['How to interpret', 'Each step down is a mass loss: a small early step is moisture, a later step can be organic capping agent. The final plateau is the inorganic residue.'],
      ['Watch out for', 'Buoyancy effects and a sample amount or heating rate that is too large, which blur the steps.']] } },
  { id: 'dsc', cat: 'thermal', name: 'DSC', full: 'Differential Scanning Calorimeter', has3D: true,
    short: 'Compares the heat flow into a sample and a reference during heating or cooling.',
    purpose: 'Melting, crystallisation and glass transitions with their energies',
    about: [
      ['Principle', 'The sample and an empty reference pan are heated together. The difference in heat needed to keep them at the same temperature is recorded.'],
      ['What it tells you', 'Transition temperatures (melting, crystallisation, glass transition) and the energy (enthalpy) of each.'],
      ['Limits', 'Transitions that overlap are hard to separate, and the first heating shows thermal history, so a second heating is often used.']],
    steps: ['A weighed sample and an empty reference pan are placed in the furnace.', 'Both are heated or cooled at the same programmed rate.', 'Sensors measure the heat-flow difference.', 'Peaks and steps in heat flow versus temperature mark transitions.'],
    parts: [['Sample and reference pans', 'Hold the sample and an empty reference.'], ['Furnace and heat-flow sensor', 'Heats both pans and measures the difference in heat flow.'], ['Thermocouples', 'Measure the temperatures.'], ['Purge gas', 'Keeps an inert, dry atmosphere.'], ['Cooling system', 'Allows controlled cooling and low-temperature work.'], ['Computer', 'Controls the program and plots the curve.']],
    workflow: [
      ['Weigh and seal', 'Weigh a few milligrams into a pan and seal it; use an empty pan as reference.'],
      ['Set the program', 'Choose heating and cooling rates and the temperature range.'],
      ['Run heat–cool–heat', 'Record the first heating, a cooling step and a second heating.'],
      ['Baseline correction', 'Correct the baseline of the heat-flow curve.'],
      ['Identify transitions', 'Mark endothermic and exothermic peaks and steps (check whether the instrument plots exothermic up or down).'],
      ['Quantify', 'Integrate peak areas to get enthalpy and report onset and peak temperatures.']],
    res: { what: 'A DSC curve plots heat flow against temperature.', items: [
      ['Axes', 'x: temperature (°C); y: heat flow (mW or W/g). The direction of endothermic and exothermic peaks depends on the plotting convention shown on the axis.'],
      ['How to interpret', 'A melting peak is endothermic and its area is the enthalpy of fusion; crystallisation is exothermic; a glass transition appears as a step in the baseline.'],
      ['Watch out for', 'Thermal history in the first heating, pan–sample contact, and moisture loss that mimics a transition.']] } },
  { id: 'dta', cat: 'thermal', name: 'DTA', full: 'Differential Thermal Analyzer', has3D: true,
    short: 'Records the temperature difference between a sample and an inert reference during heating.',
    purpose: 'Transition and reaction temperatures such as melting, crystallisation and decomposition',
    about: [
      ['Principle', 'Sample and an inert reference are heated side by side. When the sample absorbs or releases heat, its temperature lags or leads the reference, and ΔT is recorded.'],
      ['What it tells you', 'The temperatures of phase changes and reactions, including at high temperature.'],
      ['Limits', 'Mainly qualitative: energies are less reliable than with DSC.']],
    steps: ['Sample and reference crucibles sit in one furnace.', 'The furnace heats both at the same rate.', 'Thermocouples measure the temperature difference ΔT.', 'Peaks in ΔT versus temperature mark endothermic and exothermic events.'],
    parts: [['Sample and reference crucibles', 'Hold the sample and an inert reference such as alumina.'], ['Furnace', 'Heats both crucibles, up to high temperatures.'], ['Differential thermocouples', 'Measure the temperature difference between them.'], ['Purge gas', 'Controls the atmosphere (inert or oxidising).'], ['Computer', 'Controls the program and plots ΔT.']],
    workflow: [
      ['Prepare', 'Weigh the sample into a crucible and fill the reference crucible with an inert material.'],
      ['Load', 'Place both in the furnace and set the gas flow.'],
      ['Set the program', 'Choose the heating rate and final temperature.'],
      ['Run', 'Heat and record ΔT against temperature.'],
      ['Process', 'Find the baseline and mark the peaks.'],
      ['Interpret', 'Assign endothermic peaks (melting, loss of water) and exothermic peaks (crystallisation, oxidation), often together with TGA.']],
    res: { what: 'A DTA curve plots the temperature difference ΔT against temperature.', items: [
      ['Axes', 'x: temperature (°C); y: ΔT (°C or µV) between sample and reference.'],
      ['How to interpret', 'A peak in one direction is endothermic and in the other exothermic. Peak onset gives the event temperature.'],
      ['Watch out for', 'The sign convention is instrument specific; sample mass and packing change peak shape.']] } },
  /* ---------------- Surface area and porosity ---------------- */
  { id: 'bet', cat: 'bet', name: 'BET', full: 'Brunauer–Emmett–Teller Gas Adsorption Analysis', has3D: true,
    short: 'Measures how much nitrogen gas a powder adsorbs at liquid-nitrogen temperature.',
    purpose: 'Specific surface area, pore volume and pore size',
    about: [
      ['Principle', 'Nitrogen molecules stick to the surface of a powder in layers. The amount adsorbed at different pressures gives the surface area (BET theory).'],
      ['What it tells you', 'Specific surface area (m²/g), pore volume and pore-size distribution.'],
      ['Limits', 'The sample must be degassed first; very low surface areas are hard to measure, and the BET model applies only in a limited pressure range.']],
    steps: ['The sample is heated under vacuum to remove adsorbed gas.', 'The tube is cooled in liquid nitrogen (77 K).', 'Nitrogen is dosed in steps and the adsorbed amount is measured from the pressure change.', 'The isotherm gives surface area (BET) and pore information.'],
    parts: [['Degassing station', 'Heats the sample under vacuum to clean its surface.'], ['Sample tube', 'Holds the weighed powder.'], ['Liquid nitrogen Dewar', 'Keeps the sample at 77 K.'], ['Gas manifold and pressure sensors', 'Dose known amounts of gas and measure pressure.'], ['Vacuum pump', 'Evacuates the system.'], ['Computer', 'Controls dosing and calculates results.']],
    workflow: [
      ['Weigh', 'Weigh the empty tube and the sample.'],
      ['Degas', 'Heat under vacuum so water and other gases leave the surface.'],
      ['Reweigh', 'Weigh the degassed sample to get its true mass.'],
      ['Measure the isotherm', 'Cool in liquid nitrogen and record adsorption (and desorption) versus relative pressure.'],
      ['BET analysis', 'Fit the BET equation in its valid pressure range (typically about 0.05–0.30 P/P₀) to get the surface area.'],
      ['Pore analysis', 'Use the isotherm and a suitable model to estimate pore volume and size distribution.']],
    res: { what: 'An isotherm plots the amount of gas adsorbed against relative pressure.', items: [
      ['Axes', 'x: relative pressure P/P₀ (0 to 1); y: gas volume adsorbed (cm³/g at STP).'],
      ['How to interpret', 'The isotherm shape (IUPAC types I–VI) indicates the pore type; a hysteresis loop between adsorption and desorption points to mesopores. The BET plot gives the monolayer capacity and so the surface area in m²/g.'],
      ['Watch out for', 'Incomplete degassing, and using a pressure range outside where BET theory applies.']] } },
  /* ---------------- Magnetic characterisation ---------------- */
  { id: 'vsm', cat: 'mag', name: 'VSM', full: 'Vibrating Sample Magnetometer', has3D: true,
    short: 'Vibrates a sample in a magnetic field and measures the voltage induced in pickup coils.',
    purpose: 'Magnetisation curves: saturation, coercivity and remanence',
    about: [
      ['Principle', 'A magnetised sample vibrating near coils induces a voltage (Faraday’s law) proportional to its magnetic moment.'],
      ['What it tells you', 'The M–H loop: saturation magnetisation, coercivity, remanence, and whether particles are ferromagnetic or superparamagnetic.'],
      ['Limits', 'The sample holder and diamagnetic background must be subtracted, and mass or volume must be known precisely.']],
    steps: ['An electromagnet applies a field that is swept up and down.', 'A vibrator oscillates the sample between pickup coils.', 'The induced voltage is measured with a lock-in amplifier.', 'The voltage gives the magnetic moment at each field.'],
    parts: [['Electromagnet', 'Produces the applied magnetic field.'], ['Vibrator and sample rod', 'Oscillate the sample at a fixed frequency.'], ['Pickup coils', 'Detect the changing flux from the sample.'], ['Lock-in amplifier', 'Extracts the small signal at the vibration frequency.'], ['Hall probe (gaussmeter)', 'Measures the applied field.'], ['Computer', 'Controls the field sweep and plots M versus H.']],
    workflow: [
      ['Prepare', 'Weigh the sample and pack it in a holder.'],
      ['Calibrate', 'Check the moment scale with a standard material.'],
      ['Mount and centre', 'Fix the holder on the rod and centre the sample between the coils.'],
      ['Sweep the field', 'Sweep from +H to −H and back while recording the moment.'],
      ['Correct', 'Subtract the holder and diamagnetic background and normalise by mass.'],
      ['Extract parameters', 'Read saturation magnetisation, coercivity and remanence from the loop.']],
    res: { what: 'A VSM measurement plots magnetisation against applied field (M–H loop).', items: [
      ['Axes', 'x: applied field H (Oe or kA/m); y: magnetisation M (emu/g).'],
      ['How to interpret', 'The plateau is the saturation magnetisation Ms; where the loop crosses the field axis is the coercivity Hc; where it crosses the M axis is the remanence Mr. A loop with almost no opening points to superparamagnetic particles.'],
      ['Watch out for', 'Background from the holder, wrong mass, and a sample that is not centred.']] } },
  { id: 'msus', cat: 'mag', name: 'Magnetic Susceptibility', full: 'Magnetic Susceptibility Measurement', has3D: true,
    short: 'Measures how strongly a material becomes magnetised in an applied field.',
    purpose: 'Type of magnetism and number of unpaired electrons',
    about: [
      ['Principle', 'The susceptibility χ is the ratio of induced magnetisation to the applied field. It is measured with a balance (Gouy or Evans method) or with a magnetometer.'],
      ['What it tells you', 'Whether a material is diamagnetic or paramagnetic, and from the effective moment the number of unpaired electrons.'],
      ['Limits', 'Diamagnetic contributions must be corrected, and packing of the sample affects balance methods.']],
    steps: ['A sample tube is placed in or near a magnetic field.', 'The force or induced moment is measured.', 'The susceptibility is calculated from the measurement and the sample mass.', 'The effective magnetic moment is found from the susceptibility and temperature.'],
    parts: [['Magnet', 'Provides a known magnetic field.'], ['Sample tube', 'Holds the packed sample.'], ['Balance or sensing coil', 'Measures the force or induced signal.'], ['Temperature control', 'Allows measurements at fixed or varying temperature.'], ['Computer', 'Records data and calculates χ.']],
    workflow: [
      ['Calibrate', 'Measure a standard of known susceptibility.'],
      ['Pack the sample', 'Fill the tube uniformly to a fixed height.'],
      ['Measure', 'Record the signal with and without the field.'],
      ['Calculate', 'Convert to mass and molar susceptibility.'],
      ['Correct', 'Correct for diamagnetism of the sample and holder.'],
      ['Interpret', 'Derive the effective magnetic moment and number of unpaired electrons, and compare with expected values.']],
    res: { what: 'Results are tabulated or plotted as susceptibility against temperature.', items: [
      ['Axes', 'x: temperature (K); y: susceptibility χ (or 1/χ).'],
      ['How to interpret', 'A negative χ means diamagnetic; a positive χ means paramagnetic. A straight line in 1/χ versus T indicates Curie–Weiss behaviour; its slope gives the effective moment.'],
      ['Watch out for', 'Impurities, diamagnetic corrections, and inconsistent sample packing.']] } },
  /* ---------------- Surface and interaction analysis ---------------- */
  { id: 'spr', cat: 'surf', name: 'SPR', full: 'Surface Plasmon Resonance Spectroscopy', has3D: true,
    short: 'Detects changes in the refractive index at a thin gold film as molecules bind to it.',
    purpose: 'Real-time, label-free binding of molecules to surfaces',
    workflow: [
      ['Sensor chip preparation', 'Clean the gold chip and attach (immobilise) the capture molecule or functional layer.'],
      ['Baseline', 'Flow running buffer until the signal is stable.'],
      ['Association', 'Inject the analyte at one or more concentrations and record the rising response.'],
      ['Dissociation', 'Switch back to buffer and record the falling response.'],
      ['Regeneration', 'Remove the bound analyte so the chip can be reused.'],
      ['Data fitting', 'Fit the sensorgrams to obtain rate constants and the affinity.'],
      ['Interpretation and reporting', 'Report kₐ, k_d and K_D, and check for buffer jumps and non-specific binding.']] }
];
