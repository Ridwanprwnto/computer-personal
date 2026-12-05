class ScreensaverStore {
	active = $state(false);

	/** Starts the screen saver right away (Display Properties → Preview). */
	preview() {
		this.active = true;
	}

	dismiss() {
		this.active = false;
	}
}

export const screensaver = new ScreensaverStore();
