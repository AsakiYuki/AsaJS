import { Anchor, Label, Modify } from ".."

const label = Label({
	text: "Hello World!",
	shadow: true,
})

Modify("start", "start_screen_content").insertChild(label, {
	offset: [0, 5],
	layer: 50,
	anchor: Anchor.TOP_MIDDLE,
})
