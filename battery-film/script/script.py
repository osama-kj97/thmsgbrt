"""The full short, line by line. Run it to voice every line, time the film, check the numbers and write SCRIPT.md."""
import asyncio, subprocess, pathlib
VOICE, RATE = "en-US-AndrewNeural", "+8%"
# (narration, Arabic, silence after it in seconds, [shots])
S = [
("1. الخطّاف", [
 ("What if you ran on a battery, just like your phone?", "ماذا لو كنت تعمل ببطارية، مثل جوالك تمامًا؟", .25, ["الطفل نايم، وعلى صدره بطارية شاشتها zzz. جنبه جوال 100%", "الجوال يرن ويهتز، الطفل يفتح عين وحدة"]),
 ("You slept eight hours. You should be at a hundred percent.", "نمت ثمان ساعات. المفروض تكون على 100%.", .15, ["يتمطى ويتثاوب", "تخيّله: بطارية مرسومة تمتلي لين 100%"]),
 ("You're at nine.", "أنت على 9%.", .8, ["يبتسم، يطالع صدره... **9%**. الكاميرا تندفع، ويتجمد وجهه"]),
 ("Because at midnight, your cat found the charger. And ate it.", "لأن قطتك لقت الشاحن عند نص الليل. وأكلته.", .4, ["ليل، 00:00. راس القطة يطلع من طرف السرير وتسحب السلك", "الصباح: القطة على 100%، وطرف السلك الممضوغ طالع من فمها. تبلع"])]),
("2. القاعدة", [
 ("Now everything costs you. Stairs, two percent. Waving at the neighbor, four.", "الحين كل شي له ثمن. الدرج 2%. والسلام على الجارة 4%.", .3, ["الباب ينفتح ويطلع الطفل متردد", "ينزل درج بيته. **-2%** ← 7", "الجارة تلوّح بحماس، فيلوّح لها", "**-4%** ← 3. يده تطيح"]),
 ("Hit zero, and you stop. Right where you are.", "إذا وصلت صفر، تتوقف. مكانك بالضبط.", .7, ["رجل واقف متجمد عند محطة الباص على 0%، وحمامة على راسه", "الطفل يبلع ريقه ويمشي على أطراف أصابعه"])]),
("3. الاكتشاف", [
 ("Then Grandpa takes your hand, and squeezes. Your number goes up.", "بعدها يمسك جدك يدك ويضغط عليها. ويرتفع رقمك.", .3, ["الطفل منهار على الكرسي، والجد يمد يده", "قريب على الأيدي: يد الجد **تضغط**", "رقم الطفل يطلع 3 ← 42، وعيونه تكبر"]),
 ("His goes down.", "ورقمه ينزل.", .9, ["رقم الجد ينزل 52 ← 13، وهو مبتسم"]),
 ("That's the rule. Whoever squeezes, gives.", "هذي القاعدة: اللي يضغط، يعطي.", .6, ["رسمة بسيطة: يدين، والشحن يمشي من اليد اللي تضغط"])]),
("4. الطمع", [
 ("So at school, you stop squeezing.", "فلما توصل المدرسة، تبطل تضغط.", .25, ["يطلع درج المدرسة، **-2%** ← 40. يطالع يده، وتجيه فكرة", "يرخي يده مثل المكرونة. ابتسامة خبيثة"]),
 ("Twelve high fives. Five percent each. Nobody notices.", "12 كف بكف. 5% من كل واحد. ومحد ينتبه.", .9, ["صف من 12 طفل. كف، كف، كف، والرقم يقفز مع كل ضربة", "وراه: الأطفال اللي سلّم عليهم يتثاوبون واحد واحد"]),
 ("A hundred percent. You've never felt this good.", "100%. عمرك ما حسيت بهالروعة.", .45, ["**100%** أخضر. يقفز، وشعره يطير", "ينزل الدرج ركض، **-2%** ← 98. ما يهمه"])]),
("5. الثمن", [
 ("Then you pass the bench.", "بعدها تمر على الكرسي.", .8, ["يركض ويضحك... ويوقف فجأة. ضحكته تختفي"]),
 ("Three people walked by. Grandpa waved at every one. Four percent each.", "مروا ثلاثة أشخاص. وجدك لوّح لهم كلهم. 4% لكل واحد.", .5, ["لقطات سريعة: الجد يلوّح 13 ← 9 ← 5 ← 1، ويبتسم كل مرة"]),
 ("He's at one.", "هو الآن على 1%.", 1.1, ["قريب على صدر الجد: **1%** يومض. عيونه نص مغمضة"]),
 ("You have ninety eight. And hardly any of it is yours.", "وأنت عندك 98%. وأغلبها مو لك.", .6, ["الطفل يطالع رقمه الأخضر الكبير، وينزّل راسه"]),
 ("Keep it, he says. You need it more.", "خلّها لك، يقول. أنت تحتاجها أكثر.", .4, ["الطفل يمسك يده، والجد يهز راسه: لا"]),
 ("He pulls his hand away. You hold on. And this time, you squeeze.", "يسحب يده منك. تتمسك فيها. وهالمرة، أنت اللي تضغط.", .9, ["الجد يسحب يده، والطفل ما يفكها", "قريب على الأيدي، نفس اللقطة الأولى بالعكس: **يد الطفل تضغط**", "الجد يرجع 1 ← 36، والطفل ينزل 98 ← 63"]),
 ("Then you find all twelve friends, and give it back.", "بعدها تدور على أصحابك الـ12، وترجع لهم اللي أخذته.", .9, ["نفس الصف بالعكس: كف **بضغطة**، وكل واحد يصحصح", "رقم الطفل ينزل مع كل كف: 63 ← 3"])]),
("6. الخاتمة", [
 ("Three percent left. And the neighbor waves. A wave costs four.", "باقي 3%. والجارة تلوّح لك. والسلام يكلف 4%.", .7, ["نفس الشارع والسياج، وقت الغروب. الجارة تلوّح", "الطفل يطالع رقمه: **3%**. ثم يطالعها"]),
 ("You wave back.", "وتلوّح لها.", 2.4, ["يبتسم ويرفع يده... **0%**. يتجمد وهو مبتسم. **صمت**"]),
 ("Grandpa takes one hand. The neighbor takes the other. Then twelve friends.", "جدك يمسك يد. والجارة تمسك الثانية. وبعدهم 12 صاحب.", .4, ["يد الجد تمسك يده", "الجارة تعبر السياج وتمسك الثانية", "من فوق: سلسلة كاملة، وآخرها رجل الباص المتجمد. واحد من الأطفال يمسك يده"]),
 ("And everybody squeezes.", "والكل يضغط.", .9, ["كل الأيدي تضغط مرة وحدة. الضوء الأخضر يمشي في السلسلة، والحمامة تطير"]),
 ("Nobody's at a hundred. Nobody's at zero.", "محد على 100. ومحد على صفر.", 1.1, ["الأرقام كلها تتعادل على **28%**. الطفل يفتح عيونه"]),
 ("And tonight, you have a new charger.", "والليلة، عندك شاحن جديد.", .7, ["ليل. الطفل نايم والشاحن مشبوك، والرقم يطلع"]),
 ("For now.", "إلى الآن.", 1.0, ["عيون القطة تلمع عند طرف السرير. قطع."])]),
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
def length(f):
    """seconds of speech, without the silence around it"""
    cut = "silenceremove=start_periods=1:start_threshold=-45dB"
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-af", f"areverse,{cut},areverse,{cut}", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True).stdout
    return len(raw) / 32000
async def voice():
    import os, certifi, hashlib
    if os.environ.get("SSL_CERT_FILE"): certifi.where = lambda: os.environ["SSL_CERT_FILE"]  # edge-tts reads its certificates from certifi
    import edge_tts
    out = pathlib.Path(__file__).parent / "voice"; out.mkdir(exist_ok=True); gate = asyncio.Semaphore(3)
    name = lambda en: out / (hashlib.md5((VOICE + RATE + en).encode()).hexdigest()[:10] + ".mp3")  # a changed line gets a new voice, the rest are kept
    async def say(en):
        f, tmp = name(en), name(en).with_suffix(".part")
        async with gate:
            for k in range(5):
                if f.exists(): return
                try: await asyncio.wait_for(edge_tts.Communicate(en, VOICE, rate=RATE).save(str(tmp)), 15); tmp.rename(f)
                except Exception as e:
                    print("retry", en[:30], type(e).__name__, flush=True); await asyncio.sleep(1 + k)
            assert f.exists(), en
    await asyncio.gather(*(say(l[0]) for _, ls in S for l in ls))
    t = 0; rows = []
    for ch, lines in S:
        rows.append((ch, t, []))
        for en, ar, gap, shots in lines:
            d = length(name(en)); rows[-1][2].append((t, d, en, ar, shots)); t += d + gap
    return rows, t
def main():
    check(); rows, total = asyncio.run(voice()); c = lambda t: f"{int(t//60)}:{t%60:04.1f}"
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
