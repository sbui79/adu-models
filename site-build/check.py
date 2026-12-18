import re,os,glob,sys
root=sys.argv[1]; bad=0; n=0
for f in glob.glob(root+'/*.html')+glob.glob(root+'/models/*.html')+glob.glob(root+'/ideas/*.html')+glob.glob(root+'/calculator/*.html'):
    t=open(f).read(); d=os.path.dirname(f)
    for m in re.finditer(r'(?:href|src)="([^"#?]+)([#?][^"]*)?"',t):
        u=m.group(1)
        if re.match(r'(https?:|mailto:|data:|//)',u): continue
        n+=1
        if not os.path.exists(os.path.normpath(os.path.join(d,u))): print('MISSING',f.replace(root,''),u); bad+=1
print('checked',n,'local refs; missing',bad)
