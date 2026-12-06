import { Anchor, Label, Modify } from ".."

const label = Label({
	text: "#text",
	anchor: Anchor.TOP_MIDDLE,
	offset: [0, 5],
	layer: 50,
	shadow: true,

	"#a": 0,
	"#b": 5,
}).addBindings({
	source_property_name: `[ f'Test: #{#a} >= #{#b}: #{#a >= #b}' ]`,
	target_property_name: "#text",
})

Modify("start", "start_screen_content").insertChild(label)
