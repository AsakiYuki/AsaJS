import { Anchor, Binding, Label, Modify, Panel } from ".."

const label = Label({
	text: "Hello World!",
	shadow: true,
}).addChild(Panel(), { anchor: Anchor.TOP_MIDDLE });

Modify("start", "start_screen_content").insertChild(label, {
	offset: [0, 5],
	layer: 50,
	anchor: Anchor.TOP_MIDDLE,
})
