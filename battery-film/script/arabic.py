"""Arabic narration: python script/arabic.py fusha|shami -> out/script-voice-<name>.mp3. Pauses come from the English script."""
import asyncio, subprocess, pathlib, hashlib, sys, os
here = pathlib.Path(__file__).parent; ns = {"__file__": str(here / "script.py")}
exec((here / "script.py").read_text().replace("\nmain()\n", "\n"), ns)
gaps = [l[2] for _, ls in ns["S"] for l in ls]
LINES = {
"fusha": ("ar-SA-HamedNeural", "+28%", """ماذا لو كنتَ تعمل ببطارية، تمامًا مثل هاتفك؟
نمتَ ثماني ساعات. من المفترض أن تكون على مئة بالمئة.
لكنك على تسعة.
لأن قطتك وجدت الشاحن عند منتصف الليل. وأكلته.
الآن، كل شيء له ثمن. الدَّرَج، اثنان بالمئة. والتلويح للجارة، أربعة.
وإن وصلتَ إلى الصفر، تتوقف. في مكانك تمامًا.
ثم يمسك جدُّك يدك، ويضغط عليها. فيرتفع رقمك.
وينخفض رقمه.
هذه هي القاعدة. من يضغط، يُعطي.
لذلك، في المدرسة، تتوقف عن الضغط.
اثنتا عشرة ضربة كفّ. خمسة بالمئة من كل واحد. ولا أحد يلاحظ.
مئة بالمئة! لم تشعر بهذه الروعة من قبل.
ثم تمرّ بجانب المقعد.
مرَّ ثلاثة أشخاص. ولوَّح جدُّك لهم جميعًا. أربعة بالمئة لكل واحد.
إنه على واحد.
وأنت معك ثمانية وتسعون. ومعظمها ليس لك.
يقول لك: احتفظ بها. أنت تحتاجها أكثر مني.
يسحب يده. فتتمسك بها. وهذه المرة، أنت من يضغط.
ثم تبحث عن أصدقائك الاثني عشر، وتعيد لهم كل شيء.
بقي ثلاثة بالمئة. والجارة تلوِّح لك. والتلويح يكلّف أربعة.
فتلوِّح لها.
جدُّك يمسك يدًا. والجارة تمسك الأخرى. ثم اثنا عشر صديقًا.
والجميع يضغط.
لا أحد على مئة. ولا أحد على صفر.
والليلة، لديك شاحن جديد.
حتى الآن."""),
"shami": ("ar-JO-TaimNeural", "+24%", """شو لو كنت بتشتغل عَ البطارية، متل تلفونك بالزبط؟
نمت تمن ساعات. المفروض تكون مية بالمية.
بس إنت على تسعة.
لأنه بنص الليل، بستك لقت الشاحن. وأكلته.
هلأ كل إشي إله تمن. الدرج، تنين بالمية. والسلام عَ الجارة، أربعة.
وإذا وصلت صفر، بتوقف. مكانك بالزبط.
بعدين سيدك بمسك إيدك، وبشد عليها. ورقمك بطلع.
ورقمه بنزل.
هاي القاعدة. اللي بشد، بعطي.
فلما توصل المدرسة، بتبطل تشد.
اطنعشر كف. خمسة بالمية من كل واحد. وما حدا منتبه.
مية بالمية! عمرك ما حسيت حالك هيك.
وبعدين بتمر من جنب المقعد.
مروا تلت أشخاص. وسيدك سلّم عليهم كلهم. أربعة بالمية لكل واحد.
صار على واحد.
وإنت معك تمنية وتسعين. وأغلبهم مش إلك.
بقلك: خليهم معك. إنت محتاجهم أكتر مني.
بسحب إيده. وإنت بتضل ماسكها. وهالمرة، إنت اللي بتشد.
وبعدين بتدور على أصحابك الاطنعشر، وبترجعلهم كل إشي.
ضل تلاتة بالمية. والجارة بتسلم عليك. والسلام بكلف أربعة.
وبترد السلام.
سيدك بمسك إيد. والجارة بتمسك التانية. وبعدهم اطنعشر صاحب.
والكل بشد.
ما حدا على مية. وما حدا على صفر.
والليلة، صار عندك شاحن جديد.
لحد هلأ."""),
}
async def go(name):
    import certifi
    if os.environ.get("SSL_CERT_FILE"): certifi.where = lambda: os.environ["SSL_CERT_FILE"]
    import edge_tts
    voice, rate, text = LINES[name]; lines = text.split("\n"); assert len(lines) == len(gaps), (len(lines), len(gaps))
    d = here / "voice-ar"; d.mkdir(exist_ok=True); gate = asyncio.Semaphore(3); path = lambda s: d / (hashlib.md5((voice + rate + s).encode()).hexdigest()[:10] + ".mp3")
    async def say(s):
        f = path(s); tmp = f.with_suffix(".part")
        async with gate:
            for k in range(6):
                if f.exists(): return
                try: await asyncio.wait_for(edge_tts.Communicate(s, voice, rate=rate).save(str(tmp)), 10); tmp.rename(f)
                except Exception as e: await asyncio.sleep(.5)
            assert f.exists(), s
    await asyncio.gather(*map(say, lines)); raw = b""; cut = "silenceremove=start_periods=1:start_threshold=-45dB"
    for s, gap in zip(lines, gaps):
        raw += subprocess.run(["ffmpeg", "-v", "error", "-i", str(path(s)), "-af", f"areverse,{cut},areverse,{cut}", "-ac", "1", "-ar", "24000", "-f", "s16le", "-"], capture_output=True, check=True).stdout + b"\0\0" * int(gap * 24000)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", "-", "-af", "loudnorm=I=-16:TP=-1.5", "-b:a", "128k", f"out/script-voice-{name}.mp3"], input=raw, check=True)
    print(name, round(len(raw) / 48000, 1), "s")
asyncio.run(go(sys.argv[1]))
