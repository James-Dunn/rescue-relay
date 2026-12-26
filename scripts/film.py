"""Assemble a silent, captioned product tour from actual local browser captures."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import textwrap

ROOT=Path(__file__).resolve().parents[1]
SUB=ROOT/'submission'
# Image, duration, section, text for the lower third, and optional focus rectangle
# in CSS pixels. Captions are deliberately outside the interface.
SCENES=[
 ('cover',5,'The question','A rescue has 200 invitations for 1,000 supporters. Who should get one?',None),
 ('evidence',7,'The result','At this limit Relay found US$3,084 in past gifts per 1,000 invitations. Prior gift bands found US$2,823.',(88,411,618,93)),
 ('plan',6,'A night of care','A fictional rescue in Kuala Lumpur needs food and bedding. A local sponsor offers to match settled gifts.',None),
 ('plan',6,'Permission','Start with 1,060 examples. Exclude 42 without permission and 18 contacted too recently.',(89,274,579,87)),
 ('edit',6,'Local scoring','Give the model four facts about past giving. It never sees names, addresses or pet photos.',None),
 ('plan',6,'Open draw','Rank by expected gift value. Set aside 40 of 200 invitations for a draw so others have a chance.',(87,541,581,53)),
 ('queue',6,'Review','Staff can check the list and withdraw consent. Try one invitation without sending anything.',None),
 ('gift',6,'Make a gift','The donor sees a shared care fund. The same gift options are available to everyone.',None),
 ('review',6,'Check the split','A simulated RM20 gift gets a RM20 match. The estimated fee is RM1.60. Nothing moves on a click.',None),
 ('receipt',5,'Receipt','RM38.40 goes to care in this simulation. There is no account, card or live payment.',None),
 ('activity',5,'Match balance','One successful gift uses RM20 of the RM100 pledge. RM80 remains.',None),
 ('reversed',6,'Reverse a gift','A reversal restores the pledge. The rescue still bears the simulated processing fee.',None),
 ('evidence',7,'The test','We learned from 22,263 US letters with higher match ratios. These 11,133 one-for-one letters were held out.',None),
 ('evidence',7,'Same budget','The 9.3% edge over peak bands is donor money alone. The paired 95% range is +US$32 to +US$492 per 1,000 invites.',(760,339,434,168)),
 ('evidence',7,'Tougher test','Give staff exact peak amounts and their rule captures US$2,872. Relay still leads by 7.4% in this replay.',None),
 ('ordinary',6,'Second test','Switch to the ordinary letter. Relay also found 8.3% more historical gift dollars here.',None),
 ('loss',6,'A real loss','Halve the matched invitation budget to 10% and prior peak wins. Relay trails by 2.1%.', (420,215,441,89)),
 ('caveat',7,'The limit','Everyone in the study got a letter. We cannot tell who would have given anyway or predict Malaysian returns.',None),
 ('pilot',7,'A local test','Rehearse a three-way trial. Compare against the simple rule and usual care. Count gifts through every channel.',(85,341,595,154)),
 ('pilot',6,'Count costs','These figures are fictional. RM5 more in gifts becomes a RM2 loss against the rule after staff time and fees.',None),
 ('costs',6,'Try RM70','Add RM5 and the result flips positive. Higher opt-outs still warrant review.',None),
 ('plan',7,'A thin margin','Assume three RM20 gifts and a 25% chance of sponsorship. Expected net is RM18 after costs. No gifts loses RM49.',None),
 ('cover',7,'Next decision','The browser builds a plan in 0.4 ms on this Mac. Test for new money locally before scaling. No messages or payments sent.',None)
]
def stamp(t,ms=False):
    return (f'00:{t//60:02}:{t%60:02},000' if ms else f'{t//60}:{t%60:02}')

def run():
    dest=SUB/'relay.mp4'
    font=os.environ.get('RELAY_FONT','/System/Library/Fonts/Supplemental/Arial Bold.ttf')
    if not Path(font).is_file():
        font=subprocess.check_output(['fc-match','-f','%{file}','sans:bold'],text=True)
    with tempfile.TemporaryDirectory() as workspace:
        work=Path(workspace)
        shutil.copyfile(font,work/'display.ttf')
        subs,doc,playlist=[],[],[]
        elapsed=0
        length=sum(x[1] for x in SCENES)
        for num,(image,dur,chapter,copy,rect) in enumerate(SCENES,1):
            name='relay-'+image+'.jpg'
            still=SUB/'media'/name
            assert still.is_file()
            playlist.append(f"file 's{num}.mp4'")
            subs.append(f'{num}\n{stamp(elapsed,True)} --> {stamp(elapsed+dur,True)}\n'+textwrap.fill(copy,width=55))
            doc.append(f'|{stamp(elapsed)}–{stamp(elapsed+dur)}|[{chapter}](media/{name})|{copy}|')
            lines=textwrap.wrap(copy,width=71)
            assert len(lines)<=2
            labels=[(f'{num:02} / {len(SCENES):02}',16,153,765,'0xB8B6E0'),
                    (chapter,23,153,794,'0xFFCD75')]
            for line_no,line in enumerate(lines):
                labels.append((line,28,404,764+40*line_no if len(lines)>1 else 787,'0xFFFDF6'))
            filters=['scale=1280:720:flags=lanczos:out_range=tv','setsar=1','format=yuv420p']
            filters.extend(['pad=1600:900:160:16:0x211e41','drawbox=x=160:y=874:w=1280:h=4:c=0x514c72:t=fill',
                            f"drawbox=x=160:y=874:w={int(1280*(elapsed+dur)/length)}:h=4:c=0xffc966:t=fill"])
            for j,(text,sz,x,y,color) in enumerate(labels):
                (work/f'text{j}').write_text(text)
                filters.append(f'drawtext=fontfile=display.ttf:textfile=text{j}:expansion=none:fontsize={sz}:x={x}:y={y}:fontcolor={color}')
            # Capture frames are still. Render one composite and repeat it without re-rasterizing.
            filters+=['loop=loop=-1:size=1:start=0','settb=1/24','setpts=N']
            if rect:
                x,y,w,h=rect
                filters.append(f"drawbox=x={x+160}:y={y+16}:w={w}:h={h}:c=0xe78f18:t=4:enable='between(t,0.35,{dur-0.2})'")
            subprocess.run(['ffmpeg','-loglevel','error','-threads','2','-i',str(still),
                '-vf',','.join(filters),'-an','-r','24','-frames:v',str(24*dur),'-c:v','libx264',
                '-crf','16','-preset','veryfast','-threads','3','-pix_fmt','yuv420p',
                f's{num}.mp4'],cwd=work,check=True)
            elapsed+=dur
        (work/'clips.txt').write_text('\n'.join(playlist)+'\n')
        subprocess.run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','0','-i','clips.txt','-c','copy',
            '-movflags','+faststart',str(dest)],cwd=work,check=True)
    (SUB/'relay.srt').write_text('\n\n'.join(subs)+'\n')
    (SUB/'storyboard.md').write_text("""# Rescue Relay · Demo storyboard

The local video is a silent, captioned sequence of actual browser screenshots. The timestamps below double as a reading script. No live payment or contact occurred.

For a continuous take, start on Evidence at the 20% budget. Visit Campaign, edit the fictional audience and review the 200 invitations. Try the first invitation. Review RM20, simulate success, then open Activity and reverse the gift. On Evidence switch to No match, then return to the one-for-one offer at 10%. Open the limitations and visit the pilot. Change the example Relay gifts from 65 to 70. Return to the original campaign. Keep personal data out of the recording.

The historical study used real US donations. All Malaysian amounts, people, prepared audiences and sponsorships shown in the prototype are fictional.

|Time|Screen|Caption|
|---|---|---|
"""+'\n'.join(doc)+f'\n\nTotal duration is {elapsed} seconds. All time codes are relative to the start. The caption file is available for accessibility.\n')
    print('Duration',elapsed)
if __name__=='__main__':
    run()
