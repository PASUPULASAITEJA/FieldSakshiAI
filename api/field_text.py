"""Conservative field dictation normalization. Never infer a missing unit or value."""
import re
from contextvars import ContextVar

vocabulary = ContextVar("field_words", default="")

EN = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split()
HI = """शून्य एक दो तीन चार पाँच छह सात आठ नौ
दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस
बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस
तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस
चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास
पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ
साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर
सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्नासी
अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सतासी अट्ठासी नवासी
नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे""".split()
NUM = dict(zip(EN, range(20)))
NUM.update(zip(HI, range(100)))
NUM.update({'पांच':5,'छः':6,'पन्द्रह':15})
for i, tens in enumerate(TENS, 2):
    NUM[tens] = i*10
    for j, unit in enumerate(EN[1:10],1):
        NUM[tens+' '+unit] = i*10+j
UNITS = set("""volts volt amps amp amperes watts watt kilowatts millimeters millimetres centimeters
centimetres meters metres meter metre feet foot inches inch liters litres kilograms kg bar psi
degrees percent minutes hours seconds panels pumps valves bolts cables poles pipes
वोल्ट एम्पियर वाट किलोवाट मिलीमीटर सेंटीमीटर मीटर फीट इंच लीटर किलोग्राम डिग्री प्रतिशत मिनट घंटे सेकंड पैनल पंप वाल्व बोल्ट केबल पाइप""".split())
GUARD = set("hundred thousand million lakh crore and point half quarter सौ हजार हज़ार लाख करोड़ दशमलव साढ़े पौने सवा और".split())
TERMS = ('pump','valve','pressure','gauge','pipeline','leakage','meter','inspection',
         'transformer','circuit breaker','voltage','earthing','inverter','solar panel',
         'serial number','site ID','PPE','torque','flow rate','cable','hydrant','compressor')
SPELLINGS = {
 'hi':{'पम्प':'पंप','वोल्टेज़':'वोल्टेज','मीटर्':'मीटर','इन्स्पेक्शन':'इंस्पेक्शन','एम्पीयर':'एम्पियर','किलोवॉट':'किलोवाट'},
 'en':{'kilowats':'kilowatts','milimeters':'millimeters','volatge':'voltage','guage':'gauge'}
}
TOKEN = re.compile(r'[A-Za-z0-9०-९ऀ-ॣ]+')
def hints(task):
    source=' '.join([str(task.get('title','')), *map(str,task.get('steps',[])[:40])]).lower()
    return ', '.join(term for term in TERMS if re.search(r'\b'+re.escape(term.lower())+r'\b',source))[:180]

def draft(raw, lang):
    if lang not in SPELLINGS:
        return {'text':raw}
    text=TOKEN.sub(lambda m: SPELLINGS[lang].get(m[0].lower(),m[0]),raw)
    tokens=list(TOKEN.finditer(text))
    changes=[]
    for i,unit in enumerate(tokens):
        if not i or unit[0].lower() not in UNITS:
            continue
        last=tokens[i-1]
        if not text[last.end():unit.start()].isspace():
            continue
        j=i-1
        if j and tokens[j-1][0].lower() in TENS and last[0].lower() in EN[1:10] and text[tokens[j-1].end():last.start()] in (' ','-'):
            j-=1
        first=tokens[j]
        key=' '.join(t[0].lower() for t in tokens[j:i])
        if key not in NUM:
            continue
        if j:
            prev=tokens[j-1][0].lower()
            if prev in GUARD or prev in NUM or prev.isdigit():
                continue
        changes.append((first.start(),last.end(),str(NUM[key])))
    for start,end,value in reversed(changes):
        text=text[:start]+value+text[end:]
    return {'text':text,'raw_text':raw}
