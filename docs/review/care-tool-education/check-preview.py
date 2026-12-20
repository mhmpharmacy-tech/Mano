from html.parser import HTMLParser
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
TOPICS = ['syringe','dropper','cup','spacer','equipment','suspension','thermometer']
FORBIDDEN = {'script','iframe','form','input','img','audio','video','textarea','select','object','embed'}
DOSE = re.compile(r'\d+(?:[.٫]\d+)?\s*(?:mg\b|mL\b|میلی‌لیتر|پاف|قطره)', re.I)


class ReviewPage(HTMLParser):
    def __init__(self):
        super().__init__()
        self.cards = {}
        self.current = None
        self.root = {}
        self.robots = False
        self.copy = []

    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag in FORBIDDEN or any(key.startswith('on') for key in a):
            raise ValueError('Executable, input or unsolicited media in review: '+tag)
        if tag=='html':
            self.root=a
        if tag=='meta' and a.get('name')=='robots':
            self.robots=a.get('content')=='noindex,nofollow'
        if tag=='details':
            key=a.get('id')
            if self.current is not None or key not in TOPICS or key in self.cards or a.get('name')!='tool-lanes':
                raise ValueError('Review topics must be unique sibling disclosures')
            self.current=key
            self.cards[key]={'summary':0,'svg':0,'holds':0,'open':'open' in a}
        if self.current:
            card=self.cards[self.current]
            if tag=='summary': card['summary']+=1
            if tag=='svg':
                if a.get('aria-hidden')!='true': raise ValueError('Schematic must be decorative')
                card['svg']+=1
            if tag=='section' and a.get('class')=='hold':
                if a.get('aria-label')!='در انتظار تأیید': raise ValueError('Missing hold announcement')
                card['holds']+=1
    def handle_endtag(self,tag):
        if tag=='details': self.current=None

    def handle_data(self,data):
        if data.strip():self.copy.append(data)


def validate(html):
    p=ReviewPage()
    p.feed(html)
    p.close()
    if p.root.get('lang')!='fa' or p.root.get('dir')!='rtl' or not p.robots:
        raise ValueError('Persian RTL and noindex are required')
    if list(p.cards)!=TOPICS or sum(x['open'] for x in p.cards.values())!=1:
        raise ValueError('Seven independent review topics required')
    if any(any(x[k]!=1 for k in ('summary','svg','holds')) for x in p.cards.values()):
        raise ValueError('Each topic requires one reachable summary, drawing, and hold')
    text=' '.join(p.copy)
    for statement in ('نه راهنمای مصرف خانواده','این نسخه دوز، تبدیل واحد','قاشق خانگی به‌عنوان ابزار دقیق اندازه‌گیری معرفی نمی‌شود'):
        if statement not in text:raise ValueError('Missing safety disclosure')
    if DOSE.search(text):
        raise ValueError('No dose or preparation amounts in this review preview')


def run_negative_cases(html):
    cases=[
        html.replace('name="robots" content="noindex,nofollow"', 'name="robots" content="index,follow"',1),
        html.replace('class="hold" aria-label="در انتظار تأیید"','class="normal"',1),
        html.replace('id="thermometer"','id="syringe"',1),
        html.replace('<main>','<main><form><input></form>',1),
        html.replace('<main>','<main><p>نمونه ۲٫۵ mL</p>',1),
        html.replace('<main>','<main onclick="alert(0)">',1),
        html.replace('نه راهنمای مصرف خانواده','راهنمای مصرف خانواده',1),
    ]
    for i,case in enumerate(cases,1):
        if case==html:raise AssertionError(f'Mutation {i} had no effect')
        try:validate(case)
        except ValueError:continue
        raise AssertionError(f'Unsafe mutation {i} passed')


if __name__=='__main__':
    html=(ROOT/'index.html').read_text(encoding='utf-8')
    validate(html)
    run_negative_cases(html)
    print('PASS: seven module guards; seven negative cases rejected.')
