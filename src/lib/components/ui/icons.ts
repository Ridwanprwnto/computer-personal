const icons = {
	computer: `
		<rect x="1" y="2" width="14" height="9" fill="#c0c0c0" stroke="#000"/>
		<rect x="2" y="3" width="12" height="7" fill="#008080"/>
		<rect x="3" y="4" width="10" height="5" fill="#00b0b0"/>
		<rect x="5" y="11" width="6" height="1" fill="#808080"/>
		<rect x="3" y="12" width="10" height="2" fill="#c0c0c0" stroke="#000"/>
	`,
	folder: `
		<path d="M1 3h5l1 1h8v10H1z" fill="#f0c000" stroke="#000"/>
		<path d="M2 6h12v7H2z" fill="#ffe060" stroke="#000"/>
		<path d="M2 6h12v1H2z" fill="#fff3a0"/>
	`,
	'folder-open': `
		<path d="M1 3h5l1 1h8v4H1z" fill="#f0c000" stroke="#000"/>
		<path d="M1 7h14l-2 7H1z" fill="#ffe060" stroke="#000"/>
		<path d="M2 8h12l-1 5H2z" fill="#fff3a0"/>
	`,
	document: `
		<path d="M3 1h7l3 3v11H3z" fill="#fff" stroke="#000"/>
		<path d="M10 1v3h3" fill="#c0c0c0" stroke="#000"/>
		<rect x="5" y="6" width="6" height="1" fill="#000080"/>
		<rect x="5" y="8" width="6" height="1" fill="#000080"/>
		<rect x="5" y="10" width="4" height="1" fill="#000080"/>
	`,
	blog: `
		<path d="M3 1h7l3 3v11H3z" fill="#fff" stroke="#000"/>
		<path d="M10 1v3h3" fill="#c0c0c0" stroke="#000"/>
		<rect x="5" y="5" width="6" height="1" fill="#000080"/>
		<rect x="5" y="7" width="6" height="1" fill="#000080"/>
		<rect x="5" y="9" width="6" height="1" fill="#000080"/>
		<rect x="5" y="11" width="4" height="1" fill="#000080"/>
		<path d="M11 11l3-3 1 1-3 3-2 1z" fill="#f0c000" stroke="#000"/>
	`,
	mail: `
		<rect x="1" y="3" width="14" height="10" fill="#fff" stroke="#000"/>
		<path d="M1 4l7 5 7-5" fill="none" stroke="#000"/>
		<path d="M1 12l5-4M15 12l-5-4" fill="none" stroke="#808080"/>
	`,
	certificate: `
		<circle cx="8" cy="6" r="4" fill="#f0c000" stroke="#000"/>
		<circle cx="8" cy="6" r="2" fill="#fff3a0" stroke="#000"/>
		<path d="M6 9l-1 6 3-2 3 2-1-6" fill="#d00000" stroke="#000"/>
		<path d="M7 5h2v2H7z" fill="#fff"/>
	`,
	contact: `
		<circle cx="8" cy="5" r="3" fill="#e8c0a0" stroke="#000"/>
		<path d="M2 15c0-3 3-5 6-5s6 2 6 5z" fill="#000080" stroke="#000"/>
		<rect x="4" y="1" width="8" height="14" fill="none" stroke="#000" opacity="0"/>
	`,
	bin: `
		<path d="M4 4h8l-1 11H5z" fill="#c0c0c0" stroke="#000"/>
		<path d="M3 3h10v2H3z" fill="#dfdfdf" stroke="#000"/>
		<rect x="6" y="6" width="1" height="7" fill="#808080"/>
		<rect x="9" y="6" width="1" height="7" fill="#808080"/>
		<path d="M6 2h4" stroke="#000"/>
	`,
	settings: `
		<rect x="6" y="1" width="4" height="3" fill="#808080" stroke="#000"/>
		<rect x="6" y="12" width="4" height="3" fill="#808080" stroke="#000"/>
		<rect x="1" y="6" width="3" height="4" fill="#808080" stroke="#000"/>
		<rect x="12" y="6" width="3" height="4" fill="#808080" stroke="#000"/>
		<circle cx="8" cy="8" r="4" fill="#c0c0c0" stroke="#000"/>
		<circle cx="8" cy="8" r="1.5" fill="#000080"/>
	`,
	run: `
		<rect x="1" y="2" width="14" height="12" fill="#c0c0c0" stroke="#000"/>
		<rect x="1" y="2" width="14" height="3" fill="#000080"/>
		<path d="M4 8l4 2-4 2z" fill="#00a800" stroke="#000"/>
		<rect x="9" y="8" width="4" height="1" fill="#000"/>
		<rect x="9" y="10" width="3" height="1" fill="#000"/>
	`,
	help: `
		<circle cx="8" cy="8" r="7" fill="#0000d8" stroke="#000"/>
		<path d="M6 5c0-2 4-2 4 0 0 1-2 1-2 3" fill="none" stroke="#fff" stroke-width="2"/>
		<rect x="7" y="11" width="2" height="2" fill="#fff"/>
	`,
	shutdown: `
		<circle cx="8" cy="8" r="6" fill="#d00000" stroke="#000"/>
		<path d="M8 4v4" stroke="#fff" stroke-width="2"/>
		<path d="M5 6a4 4 0 1 0 6 0" fill="none" stroke="#fff" stroke-width="2"/>
	`,
	speaker: `
		<path d="M2 6h3l4-4v12l-4-4H2z" fill="#c0c0c0" stroke="#000"/>
		<path d="M11 5c2 2 2 4 0 6M13 3c3 3 3 7 0 10" fill="none" stroke="#000"/>
	`,
	'speaker-muted': `
		<path d="M2 6h3l4-4v12l-4-4H2z" fill="#c0c0c0" stroke="#000"/>
		<path d="M11 6l4 4M15 6l-4 4" stroke="#d00000" stroke-width="2"/>
	`,
	music: `
		<path d="M6 13V3l7-2v10" fill="none" stroke="#000" stroke-width="1.5"/>
		<ellipse cx="4" cy="13" rx="2.5" ry="2" fill="#000080" stroke="#000"/>
		<ellipse cx="11" cy="11" rx="2.5" ry="2" fill="#000080" stroke="#000"/>
	`,
	video: `
		<rect x="1" y="2" width="14" height="11" fill="#c0c0c0" stroke="#000"/>
		<rect x="2" y="3" width="12" height="9" fill="#000"/>
		<path d="M6 5l5 2.5L6 10z" fill="#fff"/>
		<rect x="5" y="13" width="6" height="1" fill="#808080"/>
		<rect x="3" y="14" width="10" height="1" fill="#c0c0c0" stroke="#000"/>
	`,
	error: `
		<circle cx="8" cy="8" r="7" fill="#d00000" stroke="#000"/>
		<path d="M5 5l6 6M11 5l-6 6" stroke="#fff" stroke-width="2"/>
	`,
	warning: `
		<path d="M8 1l7 13H1z" fill="#f0c000" stroke="#000"/>
		<rect x="7" y="5" width="2" height="5" fill="#000"/>
		<rect x="7" y="11" width="2" height="2" fill="#000"/>
	`,
	info: `
		<circle cx="8" cy="8" r="7" fill="#0000d8" stroke="#000"/>
		<rect x="7" y="6" width="2" height="6" fill="#fff"/>
		<rect x="7" y="3" width="2" height="2" fill="#fff"/>
	`,
	start: `
		<rect x="1" y="2" width="6" height="5" fill="#d00000"/>
		<rect x="8" y="2" width="6" height="5" fill="#00a800"/>
		<rect x="1" y="8" width="6" height="5" fill="#0000d8"/>
		<rect x="8" y="8" width="6" height="5" fill="#f0c000"/>
		<path d="M2 3h4v3H2zM9 3h4v3H9zM2 9h4v3H2zM9 9h4v3H9z" fill="#fff" opacity=".25"/>
	`,
	floppy: `
		<path d="M2 1h10l2 2v12H2z" fill="#c0c0c0" stroke="#000"/>
		<rect x="4" y="1" width="7" height="5" fill="#dfdfdf" stroke="#000"/>
		<rect x="9" y="2" width="2" height="3" fill="#000080"/>
		<rect x="4" y="8" width="8" height="6" fill="#fff" stroke="#000"/>
		<rect x="5" y="9" width="6" height="1" fill="#000080"/>
	`,
	network: `
		<rect x="1" y="2" width="6" height="5" fill="#c0c0c0" stroke="#000"/>
		<rect x="2" y="3" width="4" height="3" fill="#008080"/>
		<rect x="9" y="8" width="6" height="5" fill="#c0c0c0" stroke="#000"/>
		<rect x="10" y="9" width="4" height="3" fill="#008080"/>
		<path d="M4 7v3h7V8" fill="none" stroke="#000"/>
	`,
	find: `
		<circle cx="7" cy="7" r="4" fill="#fff" stroke="#000"/>
		<circle cx="7" cy="7" r="3" fill="#c0e8ff"/>
		<path d="M10 10l4 4" stroke="#000" stroke-width="2"/>
	`,
	readme: `
		<path d="M2 2h6v12H2z" fill="#fff" stroke="#000"/>
		<path d="M8 2h6v12H8z" fill="#dfdfdf" stroke="#000"/>
		<rect x="4" y="4" width="2" height="1" fill="#000080"/>
		<rect x="4" y="6" width="2" height="1" fill="#000080"/>
		<rect x="10" y="4" width="2" height="1" fill="#000080"/>
		<rect x="10" y="6" width="2" height="1" fill="#000080"/>
	`,
	display: `
		<rect x="1" y="1" width="14" height="11" fill="#c0c0c0" stroke="#000"/>
		<rect x="2" y="2" width="12" height="9" fill="#000080"/>
		<rect x="3" y="3" width="3" height="2" fill="#d00000"/>
		<rect x="6" y="3" width="3" height="2" fill="#00a800"/>
		<rect x="9" y="3" width="3" height="2" fill="#f0c000"/>
		<rect x="3" y="6" width="9" height="3" fill="#008080"/>
		<rect x="5" y="12" width="6" height="2" fill="#808080"/>
	`,
	lock: `
		<rect x="3" y="7" width="10" height="8" fill="#f0c000" stroke="#000"/>
		<path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="#000" stroke-width="2"/>
		<rect x="7" y="10" width="2" height="3" fill="#000"/>
	`,
	check: `
		<path d="M2 8l4 4 8-9" fill="none" stroke="#00a800" stroke-width="3"/>
	`,
	'arrow-right': `
		<path d="M2 7h9V4l4 4-4 4V9H2z" fill="#000080" stroke="#000"/>
	`,
	'arrow-left': `
		<path d="M14 7H5V4L1 8l4 4V9h9z" fill="#000080" stroke="#000"/>
	`,
	up: `
		<path d="M7 14V5H4l4-4 4 4H9v9z" fill="#000080" stroke="#000"/>
	`,
	home: `
		<path d="M1 8l7-6 7 6v7H1z" fill="#f0c000" stroke="#000"/>
		<path d="M3 8l5-4 5 4v6H3z" fill="#ffe060" stroke="#000"/>
		<rect x="7" y="9" width="2" height="5" fill="#000080"/>
	`,
	'file-text': `
		<path d="M3 1h7l3 3v11H3z" fill="#fff" stroke="#000"/>
		<path d="M10 1v3h3" fill="#c0c0c0" stroke="#000"/>
		<rect x="5" y="6" width="6" height="1" fill="#000"/>
		<rect x="5" y="8" width="6" height="1" fill="#000"/>
		<rect x="5" y="10" width="4" height="1" fill="#000"/>
	`,
	gamepad: `
		<rect x="1" y="4" width="14" height="8" fill="#c0c0c0" stroke="#000"/>
		<rect x="3" y="7" width="5" height="1" fill="#000"/>
		<rect x="5" y="5" width="1" height="5" fill="#000"/>
		<circle cx="11" cy="7" r="1.2" fill="#d00000" stroke="#000"/>
		<circle cx="13" cy="9" r="1.2" fill="#00a800" stroke="#000"/>
	`,
	cards: `
		<rect x="1" y="4" width="8" height="11" fill="#dfdfdf" stroke="#000"/>
		<rect x="6" y="1" width="8" height="11" fill="#fff" stroke="#000"/>
		<path d="M10 3l2.5 2.5L10 8 7.5 5.5z" fill="#d00000" stroke="#000"/>
		<rect x="8" y="9" width="4" height="1" fill="#000080"/>
	`,
	pinball: `
		<circle cx="11" cy="4" r="2.5" fill="#c0c0c0" stroke="#000"/>
		<path d="M2 14l8-5 2 4-7 3z" fill="#808080" stroke="#000"/>
		<path d="M2 3h4M2 5h3" stroke="#000080"/>
	`,
	mine: `
		<circle cx="8" cy="8" r="4" fill="#000"/>
		<path d="M8 2v3M8 11v3M2 8h3M11 8h3M4 4l2 2M12 12l-2-2M12 4l-2 2M4 12l2-2" stroke="#000" stroke-width="1.5"/>
		<rect x="7" y="6" width="2" height="2" fill="#fff"/>
	`,
	freecell: `
		<rect x="1" y="4" width="6" height="9" fill="#fff" stroke="#000"/>
		<rect x="3" y="2" width="6" height="9" fill="#dfdfdf" stroke="#000"/>
		<rect x="9" y="5" width="6" height="9" fill="#fff" stroke="#000"/>
		<rect x="5" y="5" width="3" height="1" fill="#000080"/>
		<path d="M12 8l1.5 2.5h-3z" fill="#d00000"/>
	`,
	snake: `
		<rect x="9" y="2" width="5" height="4" fill="#00a800" stroke="#000"/>
		<rect x="6" y="5" width="4" height="4" fill="#00a800" stroke="#000"/>
		<rect x="3" y="8" width="4" height="4" fill="#00a800" stroke="#000"/>
		<rect x="1" y="11" width="4" height="4" fill="#00a800" stroke="#000"/>
		<rect x="13" y="3" width="1" height="1" fill="#000"/>
		<rect x="2" y="2" width="3" height="3" fill="#d00000" stroke="#000"/>
	`,
	tetris: `
		<rect x="1" y="11" width="4" height="4" fill="#0000d8" stroke="#000"/>
		<rect x="5" y="11" width="4" height="4" fill="#f0c000" stroke="#000"/>
		<rect x="9" y="11" width="4" height="4" fill="#d00000" stroke="#000"/>
		<rect x="5" y="7" width="4" height="4" fill="#00a800" stroke="#000"/>
		<rect x="9" y="3" width="4" height="4" fill="#c0c0c0" stroke="#000"/>
		<rect x="9" y="7" width="4" height="4" fill="#0000d8" stroke="#000"/>
	`,
	breakout: `
		<rect x="1" y="2" width="4" height="3" fill="#d00000" stroke="#000"/>
		<rect x="6" y="2" width="4" height="3" fill="#f0c000" stroke="#000"/>
		<rect x="11" y="2" width="4" height="3" fill="#0000d8" stroke="#000"/>
		<rect x="3" y="6" width="4" height="3" fill="#00a800" stroke="#000"/>
		<rect x="8" y="6" width="4" height="3" fill="#d00000" stroke="#000"/>
		<circle cx="7" cy="12" r="1.5" fill="#fff" stroke="#000"/>
		<rect x="4" y="14" width="8" height="2" fill="#c0c0c0" stroke="#000"/>
	`,
	internet: `
		<circle cx="8" cy="8" r="5" fill="#0000d8" stroke="#000"/>
		<path d="M3.5 6.5c1.5 1 7.5 1 9 0" stroke="#60a0ff" fill="none"/>
		<path d="M3.5 9.5c1.5-1 7.5-1 9 0" stroke="#60a0ff" fill="none"/>
		<path d="M8 3v10" stroke="#60a0ff"/>
		<ellipse cx="8" cy="8" rx="7.5" ry="3" fill="none" stroke="#f0c000" stroke-width="1.5" transform="rotate(-25 8 8)"/>
	`,
	refresh: `
		<circle cx="8" cy="8" r="5" fill="none" stroke="#000080" stroke-width="2" stroke-dasharray="20 12"/>
		<path d="M8 1l3.5 3L8 7z" fill="#000080"/>
	`,
	stop: `
		<rect x="3" y="3" width="10" height="10" fill="#d00000" stroke="#000"/>
		<rect x="5" y="5" width="6" height="6" fill="#ff6060"/>
	`,
	star: `
		<path d="M8 1l2 5 5 .5-4 3.5 1.5 5L8 12l-4.5 3 1.5-5-4-3.5L6 6z" fill="#f0c000" stroke="#000"/>
	`,
	history: `
		<circle cx="8" cy="8" r="6" fill="#c0c0c0" stroke="#000"/>
		<path d="M8 4v4l3 2" stroke="#000080" fill="none" stroke-width="1.5"/>
	`,
	terminal: `
		<rect x="1" y="2" width="14" height="10" fill="#c0c0c0" stroke="#000"/>
		<rect x="2" y="3" width="12" height="8" fill="#000"/>
		<path d="M4 5l2 2-2 2" fill="none" stroke="#00ff00"/>
		<rect x="8" y="8" width="4" height="1" fill="#00ff00"/>
		<rect x="5" y="13" width="6" height="1" fill="#808080"/>
		<rect x="3" y="14" width="10" height="1" fill="#c0c0c0" stroke="#000"/>
	`,
	notepad: `
		<rect x="2" y="2" width="12" height="13" fill="#fff" stroke="#000"/>
		<rect x="2" y="2" width="12" height="2" fill="#f0c000" stroke="#000"/>
		<rect x="4" y="6" width="8" height="1" fill="#000080"/>
		<rect x="4" y="8" width="8" height="1" fill="#000080"/>
		<rect x="4" y="10" width="6" height="1" fill="#000080"/>
		<rect x="4" y="12" width="7" height="1" fill="#000080"/>
		<rect x="4" y="3" width="1" height="2" fill="#808080"/>
		<rect x="7" y="3" width="1" height="2" fill="#808080"/>
		<rect x="10" y="3" width="1" height="2" fill="#808080"/>
	`,
	paint: `
		<path d="M8 1c4 0 7 3 7 6 0 2-2 2-3 2h-1c-1 0-1 1-1 2 0 1 1 2 1 3 0 1-1 2-3 2-4 0-7-4-7-8S4 1 8 1z" fill="#dfdfdf" stroke="#000"/>
		<circle cx="5" cy="5" r="1.2" fill="#d00000"/>
		<circle cx="8" cy="4" r="1.2" fill="#00a800"/>
		<circle cx="11" cy="5" r="1.2" fill="#0000d8"/>
		<circle cx="5" cy="8" r="1.2" fill="#f0c000"/>
		<circle cx="8" cy="8" r="1.2" fill="#808080"/>
		<path d="M11 15l4-4 1 1-4 4z" fill="#c08040" stroke="#000"/>
	`,
	calc: `
		<rect x="2" y="1" width="12" height="14" fill="#c0c0c0" stroke="#000"/>
		<rect x="4" y="3" width="8" height="3" fill="#9fd8c8" stroke="#000"/>
		<rect x="5" y="4" width="5" height="1" fill="#000080"/>
		<rect x="4" y="8" width="2" height="2" fill="#dfdfdf" stroke="#000"/>
		<rect x="7" y="8" width="2" height="2" fill="#dfdfdf" stroke="#000"/>
		<rect x="10" y="8" width="2" height="2" fill="#dfdfdf" stroke="#000"/>
		<rect x="4" y="11" width="2" height="2" fill="#dfdfdf" stroke="#000"/>
		<rect x="7" y="11" width="2" height="2" fill="#dfdfdf" stroke="#000"/>
		<rect x="10" y="11" width="2" height="2" fill="#d00000" stroke="#000"/>
	`,
	trophy: `
		<path d="M4 2h8v4c0 3-2 5-4 5S4 9 4 6z" fill="#f0c000" stroke="#000"/>
		<path d="M4 3H2c0 3 1 4 3 4M12 3h2c0 3-1 4-3 4" fill="none" stroke="#000"/>
		<rect x="7" y="11" width="2" height="2" fill="#c08040" stroke="#000"/>
		<rect x="5" y="13" width="6" height="2" fill="#c08040" stroke="#000"/>
		<rect x="7" y="4" width="2" height="4" fill="#ffe060"/>
	`
} as const;

export type IconName = keyof typeof icons;

export function iconMarkup(name: IconName): string {
	return icons[name];
}
