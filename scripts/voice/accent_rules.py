"""Accent by phoneme rules (ACCENTS2, Dana, 30 Nov 2026; moved into the repository by VOICEPICK, 15 Dec 2026).
An English sentence is phonemised with Kokoro's own phonemiser, a rule set (a plain, described substitution of sounds: not sourced from any speaker,
no recording of a real person) is applied, and a foreign-language Kokoro preset reads the result. Rule sets and their descriptions are in
docs/swarm/voice-samples/2026-11-29-accents-2/README.md. Kokoro-82M is Apache-2.0."""
import re
VOW='aeiouɑɒɔəɚɛɜɪʊʌæɐɨɯ'
def words(ph): return re.split(r'( )',ph)
def sub_ru(ph,lvl):
    o=[]
    for w in words(ph):
        if w==' ' or not w: o.append(w); continue
        w=w.replace('θ','s').replace('ð','z')
        # r: trill word-initially, tap elsewhere; er -> short a + tap
        w=re.sub(r'^([ˈˌ]?)ɹ',r'\1r',w); w=w.replace('ɚ','ɐɾ').replace('ɹ','ɾ')
        # tense, pure vowels
        w=w.replace('ɪ','i').replace('ʊ','u').replace('æ','ɛ').replace('ʌ','a').replace('ɑː','a').replace('ɑ','a').replace('ɔː','o').replace('ɔ','o')
        w=w.replace('ᵻ','i')
        if lvl>=2:
            w=w.replace('oʊ','o').replace('eɪ','e').replace('aɪ','ai').replace('w','ʋ').replace('h','x').replace('əɾ','ɐɾ')
            w=w.replace('ə','ɐ')
        # final devoicing
        w=re.sub(r'b([^\w]*)$',r'p\1',w) if re.search(r'b[^\wˈˌ]*$',w) else w
        w=re.sub(r'd([.,:;?!]*)$',r't\1',w); w=re.sub(r'ɡ([.,:;?!]*)$',r'k\1',w)
        w=re.sub(r'v([.,:;?!]*)$',r'f\1',w); w=re.sub(r'z([.,:;?!]*)$',r's\1',w)
        o.append(w)
    return ''.join(o)
def sub_es(ph,lvl,spain=False,pr=False):
    o=[]
    for w in words(ph):
        if w==' ' or not w: o.append(w); continue
        if not spain: w=w.replace('θ','s')
        w=w.replace('ð','d' if lvl<2 else 'ð')
        w=re.sub(r'^([ˈˌ]?)ɹ',r'\1r',w); w=w.replace('ɚ','eɾ').replace('ɹ','ɾ')
        w=w.replace('ɪ','i').replace('ᵻ','i').replace('ʊ','u').replace('æ','a').replace('ʌ','a').replace('ɑː','a').replace('ɑ','a').replace('ɔː','o').replace('ɔ','o').replace('ɜː','eɾ').replace('ɜ','e')
        w=w.replace('oʊ','o').replace('eɪ','e').replace('iː','i').replace('uː','u')
        w=w.replace('ə','e' if lvl>=2 else 'ə').replace('ɐ','a')
        w=w.replace('ʒ','ʃ').replace('z','s').replace('ʤ','ʧ' if lvl>=2 else 'ʤ')
        w=re.sub(r'^([ˈˌ]?)v',r'\1b',w); w=re.sub(r'([\w])v',lambda m:m.group(1)+'β',w) if lvl>=2 else w
        # e before initial s+consonant
        w=re.sub(r'^([ˈˌ]?)(s[ptkmnlfɾrb])',lambda m:('e'+m.group(1)+m.group(2)),w) if not w.startswith('ˈ') else re.sub(r'^ˈ(s[ptkmnlfɾrb])',r'eˈ\1',w)
        if spain and lvl>=2: w=w.replace('h','x')
        if pr and lvl>=2: w=re.sub(r'ɾ([.,:;?!]*)$',r'l\1',w)
        o.append(w)
    return ''.join(o)
def sub_pt(ph,lvl):
    o=[]
    for w in words(ph):
        if w==' ' or not w: o.append(w); continue
        w=w.replace('θ','t').replace('ð','d')
        w=re.sub(r'^([ˈˌ]?)ɹ',r'\1ʁ',w); w=w.replace('ɚ','eɾ').replace('ɹ','ɾ')
        w=w.replace('ɪ','i').replace('ᵻ','i').replace('ʊ','u').replace('æ','ɛ').replace('ʌ','a').replace('ɑː','a').replace('ɑ','a').replace('ɔː','ɔ')
        w=w.replace('ə','ɐ')
        # l vocalised in coda
        w=re.sub(r'l(?=[^ˈˌ\w]*$|[^aeiouɑɔəɐɛɜɪʊʌæɨɯˈˌ])','w',w)
        # t/d softened before i
        w=re.sub(r'([ˈˌ]?)t(?=[ˈˌ]?[iɪ])',lambda m:m.group(1)+'ʧ',w) if False else re.sub(r't(?=ˈ?i)','ʧ',w)
        w=re.sub(r'd(?=ˈ?i)','ʤ',w)
        if lvl>=2:
            # nasal vowels: V + n/m/ŋ before a consonant or at word end
            w=re.sub(r'([aeiouɛɔɐ])ː?[nmŋ](?=[^aeiouɛɔɐɑəɪʊʌæˈˌ\w]|$)',lambda m:m.group(1)+'̃',w)
            # added short vowel after final stop
            w=re.sub(r'([pbtdkɡ])([.,:;?!]*)$',r'\1i\2',w)
        o.append(w)
    return ''.join(o)

def apply(rule, ph, lvl):
    if rule == 'ru': return sub_ru(ph, lvl)
    if rule == 'es': return sub_es(ph, lvl)
    if rule == 'es-pr': return sub_es(ph, lvl, pr=True)
    if rule == 'es-spain': return sub_es(ph, lvl, spain=True)
    raise ValueError(rule)
