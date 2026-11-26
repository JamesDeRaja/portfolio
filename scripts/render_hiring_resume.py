"""Generate the recruiting resume from the same content record as the homepage."""
import json
import shutil
import sys
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable, KeepTogether

ROOT = Path(__file__).resolve().parents[1]
profile = json.load(sys.stdin)
OUTPUT = ROOT / 'output/pdf/JamesDeRaja_Resume_Software-Engineering.pdf'
OUTPUT.parent.mkdir(parents=True, exist_ok=True)
ink = colors.HexColor('#172B44')
body = colors.HexColor('#252B33')
muted = colors.HexColor('#495464')
styles = {
    'name': ParagraphStyle('name', fontName='Helvetica-Bold', fontSize=23, leading=27, textColor=ink, spaceAfter=5),
    'role': ParagraphStyle('role', fontName='Helvetica-Bold', fontSize=10.5, leading=14, textColor=ink, spaceAfter=6),
    'contact': ParagraphStyle('contact', fontName='Helvetica', fontSize=8.5, leading=12, textColor=muted, spaceAfter=8),
    'body': ParagraphStyle('body', fontName='Helvetica', fontSize=9.3, leading=13.1, textColor=body, spaceAfter=6),
    'section': ParagraphStyle('section', fontName='Helvetica-Bold', fontSize=10, leading=14, textColor=ink, spaceBefore=10, spaceAfter=6),
    'job': ParagraphStyle('job', fontName='Helvetica-Bold', fontSize=9.7, leading=13.5, textColor=ink, spaceAfter=4),
    'bullet': ParagraphStyle('bullet', fontName='Helvetica', fontSize=9.1, leading=12.6, textColor=body, leftIndent=10, firstLineIndent=-8, spaceAfter=4),
}

def clean(value):
    return value.replace('–', '-').replace('—', '-').replace('’', "'").replace('·', '|')

def p(value, style='body'):
    return Paragraph(escape(clean(value)), styles[style])

story = [p(profile['name'], 'name'), p(profile['title'], 'role')]
contact = f"{profile['location']} | {profile['email']}"
story.append(p(contact, 'contact'))
story.append(Paragraph('<link href="https://james.alphaden.club">Portfolio: james.alphaden.club</link> | <link href="https://www.linkedin.com/in/james-de-raja/">LinkedIn: james-de-raja</link> | <link href="https://github.com/JamesDeRaja">GitHub: JamesDeRaja</link>', styles['contact']))
story.append(HRFlowable(width='100%', thickness=0.6, color=colors.HexColor('#CED5DE')))
story.extend([Spacer(1,8), p(profile['summary']), p('TECHNICAL SKILLS','section'), p('Java | Distributed systems | REST APIs | Webhooks | Production reliability | Fault isolation | C# / Unity | ECS / DOTS')])
story.append(p('PROFESSIONAL EXPERIENCE','section'))
for experience in profile['experience']:
    # Employment tenure is separate from the current internal title.
    header = f"{experience['organization']} | {experience['period']}"
    role = experience['title'] + (' (current title)' if experience['organization'] == 'Zoho' else ' (independent work)')
    story.append(KeepTogether([p(header,'job'),p(role,'body')]))
    for bullet in experience['bullets']:
        story.append(p('- '+bullet,'bullet'))
story.append(p('SELECTED TECHNICAL WORK','section'))
for work in profile['selectedWork'][1:]:
    url='https://james.alphaden.club'+work['href']
    story.append(Paragraph(f'<b>{escape(work["title"])}</b> - {escape(clean(work["description"]))} <link href="{url}" color="#284D76">View project</link>', styles['body']))
story.extend([p('EDUCATION','section'),p(profile['education']),p(profile['collegeSummary'])])

doc = SimpleDocTemplate(str(OUTPUT), pagesize=LETTER, rightMargin=43,leftMargin=43,topMargin=34,bottomMargin=34,title='James De Raja - Software Engineering Resume',author=profile['name'])
doc.build(story)
from pypdf import PdfReader
reader=PdfReader(OUTPUT)
if len(reader.pages) != 1:
    raise RuntimeError(f'Resume must fit one readable US Letter page; got {len(reader.pages)} pages')
text=reader.pages[0].extract_text()
for expected in ['5M+', '8,000+', '1M+', '1,500+', 'Zoho', 'EDUCATION']:
    if expected not in text: raise RuntimeError(f'Missing resume text: {expected}')
public=ROOT/'public/resume'/OUTPUT.name
shutil.copyfile(OUTPUT,public)
print(f'Generated one-page US Letter resume: {public}')
