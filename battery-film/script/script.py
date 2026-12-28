"""The full short, line by line. Run timing.py first; then this checks the numbers and writes SCRIPT.md."""
import json, pathlib
VOICE, RATE = "en-US-AndrewNeural", "+8%"
# (narration, Arabic, silence after it in seconds, [shots])
S = [
("1. الخطّاف", [
 ("What if you ran on a battery, just like your phone?", "", .25, ["الطفل نايم، وعلى صدره بطارية شاشتها zzz. جنبه جوال 100%", "الجوال يرن ويهتز، الطفل يفتح عين وحدة"]),
 ("You slept eight hours. You should be at a hundred percent.", "", .15, ["يتمطى ويتثاوب", "تخيّله: بطارية مرسومة تمتلي لين 100%"]),
 ("You're at nine.", "", .8, ["يبتسم، يطالع صدره... **9%**. الكاميرا تندفع، ويتجمد وجهه"]),
 ("Because at midnight, your cat found the charger. And ate it.", "", 0.85, ["ليل، 00:00. راس القطة يطلع من طرف السرير وتسحب السلك", "الصباح: القطة على **100%**، تشفط آخر السلك مثل السباغيتي، وتبلع"])]),
("2. القاعدة", [
 ("Now everything costs you. Stairs, two percent. Waving at the neighbor, four.", "", 0.6, ["الباب ينفتح ويطلع الطفل متردد", "ينزل درج بيته. **-2%** ← 7", "الجار يلوّح بحماس، فيلوّح له", "**-4%** ← 3. يده تطيح"]),
 ("Hit zero, and you stop. Right where you are.", "", .7, ["رجل واقف متجمد عند محطة الباص على 0%، وحمامة على راسه", "الطفل يبلع ريقه ويمشي على أطراف أصابعه"])]),
("3. الاكتشاف", [
 ("Then Grandpa takes your hand, and squeezes. Your number goes up.", "", 0.5, ["الطفل منهار على الكرسي، والجد يمد يده", "قريب على الأيدي: يد الجد **تضغط**", "رقم الطفل يطلع 3 ← 42، وعيونه تكبر"]),
 ("His goes down.", "", .9, ["رقم الجد ينزل 52 ← 13، وهو مبتسم"]),
 ("That's the rule. Whoever squeezes, gives.", "", .6, ["رسمة بسيطة: يدين، والشحن يمشي من اليد اللي تضغط"])]),
("4. الطمع", [
 ("But what if you don't?", "", .8, ["نفس رسمة الأيدي، بس يد الطفل مرخية: صديقه يضغط، والشحن يمشي باتجاه واحد"]),
 ("So at school, you stop squeezing.", "", .25, ["يطلع درج المدرسة، **-2%** ← 40. يطالع يده، وتجيه فكرة", "يرخي يده مثل المكرونة. ابتسامة خبيثة"]),
 ("Twelve high fives. Five percent each. Nobody notices.", "", .9, ["صف من 12 طفل. كف، كف، كف، والرقم يقفز مع كل ضربة", "وراه: الأطفال اللي سلّم عليهم يتثاوبون واحد واحد"]),
 ("A hundred percent. You've never felt this good.", "", .45, ["**100%** أخضر. يقفز، وشعره يطير", "ينزل الدرج ركض، **-2%** ← 98. ما يهمه"]),
 ("It lasts one street.", "", .5, ["يركض بالشارع مبسوط، ويمر قدام رجل الباص المتجمد وما يشوفه"])]),
("5. الثمن", [
 ("Then you pass Grandpa's bench.", "", .8, ["يركض ويضحك... ويوقف فجأة. ضحكته تختفي"]),
 ("Three people walked by. Grandpa waved at every one. Four percent each.", "", .5, ["لقطات سريعة: الجد يلوّح 13 ← 9 ← 5 ← 1، ويبتسم كل مرة"]),
 ("He's at one.", "", 1.1, ["قريب على صدر الجد: **1%** يومض. عيونه نص مغمضة"]),
 ("You have ninety eight. And hardly any of it is yours.", "", .6, ["الطفل يطالع رقمه الأخضر الكبير، وينزّل راسه"]),
 ("Keep it, he says. You need it more.", "", .4, ["الطفل يمسك يده، والجد يهز راسه: لا"]),
 ("He pulls his hand away. You hold on. And this time, you squeeze.", "", 1.4, ["الجد يسحب يده، والطفل ما يفكها", "قريب على الأيدي، نفس اللقطة الأولى بالعكس: **يد الطفل تضغط**", "الجد يرجع 1 ← 36، والطفل ينزل 98 ← 63"]),
 ("Then you find all twelve friends, and give it back.", "", 1.15, ["نفس الصف بالعكس: كف **بضغطة**، وكل واحد يصحصح", "رقم الطفل ينزل مع كل كف: 63 ← 3"])]),
("6. الخاتمة", [
 ("Three percent left. And the neighbor waves. A wave costs four.", "", .7, ["نفس الشارع والسياج، وقت الغروب. الجار يلوّح", "الطفل يطالع رقمه: **3%**. ثم يطالعه"]),
 ("You wave back.", "", 2.4, ["يبتسم ويرفع يده... **0%**. يتجمد وهو مبتسم. **صمت**"]),
 ("Grandpa takes one hand. The neighbor takes the other. Then twelve friends.", "", .4, ["يد الجد تمسك يده", "الجار يعبر السياج ويمسك الثانية", "من فوق: سلسلة كاملة، وفيها رجل الباص المتجمد. واحد من الأطفال يمسك يده"]),
 ("And everybody squeezes.", "", .9, ["كل الأيدي تضغط مرة وحدة. الضوء الأخضر يمشي في السلسلة، والحمامة تطير"]),
 ("Nobody's at a hundred. Nobody's at zero.", "", 1.1, ["الأرقام كلها تتعادل على **28%**. الطفل يفتح عيونه"]),
 ("And tonight, you have a new charger.", "", .7, ["ليل. الطفل نايم وماسك السلك بيديه الثنتين، والرقم يطلع"]),
 ("But the cat is patient.", "", 1.0, ["عيون القطة تلمع عند طرف السرير. قطع."])]),
]
def check():
    kid, gp, friends = 9, 52, 12
    kid -= 2; assert kid == 7; kid -= 4; assert kid == 3
    kid += 39; gp -= 39; assert (kid, gp) == (42, 13)
    kid -= 2; assert kid == 40; kid += friends * 5; assert kid == 100
    kid -= 2; gp -= 3 * 4; assert (kid, gp) == (98, 1)
    kid -= 35; gp += 35; assert (kid, gp) == (63, 36)
    kid -= friends * 5; assert kid == 3 and kid < 4   # a wave costs 4: this one empties him
    neighbor, stopped, people = 88 - 4 * 2, 0, friends + 4   # kid, Grandpa, neighbour, man at the bus stop
    each = (28 * people - gp - neighbor - stopped) / friends; assert 25 < each < 35, each   # what the friends must have, on average
def main():
    ar = (pathlib.Path(__file__).parent / "ar/narration.txt").read_text().strip().split("\n"); k = iter(ar); assert len(ar) == sum(len(ls) for _, ls in S)
    for _, ls in S: ls[:] = [(en, next(k), gap, shots) for en, _, gap, shots in ls]
    check(); T = json.loads((pathlib.Path(__file__).parent.parent / "timeline.json").read_text()); L = iter(T["lines"]); total = T["duration"]; rows = []
    for ch, ls in S:
        now = [(next(L), *l) for l in ls]; rows.append((ch, now[0][0]["start"], [(q["start"], 0, en, a, sh) for q, en, a, gap, sh in now]))
    c = lambda t: f"{int(t//60)}:{t%60:04.1f}"
    o = [f"# السيناريو: ماذا لو كنت تعمل ببطارية؟\n\nالطول المقاس بصوت الراوي: **{total:.0f} ثانية**. اللقطات: **{sum(len(l[4]) for r in rows for l in r[2])}**. كل الأرقام محسوبة.\n"]; k = 0
    for i, (ch, t, lines) in enumerate(rows):
        end = rows[i + 1][1] if i + 1 < len(rows) else total
        o.append(f"## {ch} ({c(t)} – {c(end)})\n")
        for a, d, en, ar, shots in lines:
            o.append(f"**{c(a)}** {en}  \n{ar}\n")
            for s in shots: k += 1; o.append(f"- لقطة {k}: {s}")
            o.append("")
        print(ch, c(t), round(end - t, 1), "s")
    pathlib.Path(__file__).parent.joinpath("SCRIPT.md").write_text("\n".join(o) + "\n"); print("total", round(total, 1), "s,", k, "shots,", sum(len(l[2].split()) for r in rows for l in r[2]), "words")
main()
