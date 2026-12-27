"""Run from project root with python test_accounts.py. Uses a disposable database and fictional accounts."""
import os, tempfile, json, io, time, secrets
from pathlib import Path
from contextlib import closing
from wsgiref.util import setup_testing_defaults
with tempfile.TemporaryDirectory() as temp:
    os.environ['MEAL_DB']=str(Path(temp)/'test.sqlite')
    os.environ['MEAL_ORIGIN']='https://example.test'
    os.environ.pop('MEAL_ORDER_WHATSAPP',None)
    from wsgi import application
    from backend import server as s
    def request(path,body=None,cookie='',status=200,origin=s.PUBLIC):
        e={}
        setup_testing_defaults(e)
        e.update(PATH_INFO=path,HTTP_HOST='example.test',HTTP_COOKIE=cookie,HTTP_ORIGIN=origin)
        if body is not None:
            raw=json.dumps(body).encode()
            e.update(REQUEST_METHOD='POST',CONTENT_TYPE='application/json',CONTENT_LENGTH=str(len(raw)))
            e['wsgi.input']=io.BytesIO(raw)
        result=[]
        payload=application(e,lambda code,h:result.extend([code,dict(h)]))[0]
        assert result[0].startswith(str(status)),(path,result[0])
        if 'Set-Cookie' in result[1]:
            header=result[1]['Set-Cookie']
            assert all(x in header for x in ['Secure','HttpOnly','SameSite=Strict'])
            return header.split(';')[0]
        return json.loads(payload)
    request('/api',status=403)
    request('/signup',dict(email='short@example.invalid',password='12345'),status=400)
    digits=request('/signup',dict(email='digits@example.invalid',password='123456'))
    request('/login',dict(email='digits@example.invalid',password='123456'))
    request('/signup',dict(email='letters@example.invalid',password='abcdef'))
    request('/login',dict(email='letters@example.invalid',password='abcdef'))
    password=secrets.token_urlsafe(20)
    a,b=[request('/signup',dict(email=n+'@example.invalid',password=password)) for n in ['alpha','beta']]
    from unittest.mock import patch
    def post(action,**kw): return request('/api',dict(action=action,**kw),a)
    def qty(data,table):return {x['name']:x['quantity'] for x in data[table]}
    def get(user=a):return request('/api',cookie=user)
    goal=dict(goal='Quick meal')
    request('/api/chef',goal,a,400)
    print('01 PASS empty pantry returned 400')
    post('stock',name='Rice',quantity=150)
    for q in [-1,1.5,10000001,True]:
        request('/api',dict(action='stock',name='Rice',quantity=q),a,400)
    assert qty(get(),'pantry')=={'Rice':150}
    print('02 PASS invalid stock rejected; 150g retained')
    for i in range(21):
        data=post('plan',slot=f'{i//3}-{i%3}',recipe='Chicken biryani')
    assert len(data['plan'])==21 and data['list']['Rice']==4050
    print('03 PASS 21 slots 4050g rice needed')
    request('/api',dict(action='plan',slot='7-0',recipe='Chicken biryani'),a,400)
    assert len(get()['plan'])==21
    print('04 PASS slot 22 rejected')
    original=post('add')['cart']
    for i in range(10):assert post('add')['cart']==original
    print('05 PASS 10 repeat adds stable')
    assert all(not get(b)[t] for t in ['pantry','plan','cart'])
    print('06 PASS second account empty')
    data=post('buy')
    assert not data['list'] and not data['cart'] and qty(data,'pantry')['Rice']==4200 and post('buy')['pantry']==data['pantry']
    print('07 PASS double purchase 4200g')
    post('stock',name='Rice',quantity=4199)
    assert get()['list']=={'Rice':1}
    print('08 PASS 1g short')
    with patch.dict(os.environ,GROQ_API_KEY='dummy'),patch('urllib.request.urlopen',side_effect=TimeoutError()):
        for _ in range(3): request('/api/chef',dict(goal,mode='cloud'),a,503)
        assert len(request('/api/chef',goal,a)['picks'])==3
        print('09 PASS simulated outage local 3')
        request('/api/chef',dict(goal,mode='cloud'),a,429)
        print('10 PASS fourth call 429')
    request('/admin/data',cookie=a,status=403)
    key=secrets.token_bytes(20)
    salt=secrets.token_bytes(16)
    with closing(s.connect()) as db,db:
        db.execute("INSERT INTO users(username,salt,digest,role,mfa) VALUES ('admin',?,?,'admin',?)",(salt,s.digest(password,salt),key))
    request('/admin/login',dict(password=password),status=401)
    login=dict(password=password,code=s.otp(key,int(time.time())//30))
    admin=request('/admin/login',login)
    request('/admin/login',login,status=401)
    assert request('/server/data',cookie=admin)['integrity']=='ok'
    request('/admin/data',dict(action='price',name='Rice',quantity=390),admin)
    assert request('/api',cookie=b)['catalog']['Rice'][2]==390
    request('/admin/data',dict(action='edit',name='Chicken biryani',minutes=56,method='Test method'),admin)
    dish=next(x for x in get()['ranked'] if x['name']=='Chicken biryani')
    assert dish['time']==56 and dish['steps']=='Test method'
    print('PASS admin price, recipe, MFA and role checks')
    request('/admin/logout',{},admin)
    request('/server/data',cookie=admin,status=403)

    from unittest.mock import patch
    with patch.dict(os.environ,GROQ_API_KEY='local-test'),patch('urllib.request.urlopen') as send:
        recipe=dict(title='Rice bowl',needs={'Rice':200,'Chicken':100},steps=['Cook thoroughly.'])
        send.return_value.__enter__.return_value.read.return_value=json.dumps({'choices':[{'message':{'content':json.dumps(recipe)}}]}).encode()
        request('/api',dict(action='stock',name='Rice',quantity=150),b)
        ai=request('/api/chef',dict(goal='Quick meal',mode='cloud'),b)
        for _ in range(2):
            result=request('/api',dict(action='chef_cart',needs=ai['needs']),b)
            assert qty(result,'cart')=={'Rice':50,'Chicken':100}
            result=request('/api',dict(action='draft'),b)
        assert len(result['orders'])==1 and not get()['orders']
        assert request('/api',dict(action='buy'),b)['orders'][0]['status']=='Received'
        print('PASS AI shortage, repeat add, private history, receipt')
    request('/api/recovery',dict(password='incorrect'),a,401)
    code=request('/api/recovery',dict(password=password),a)['code']
    new=secrets.token_urlsafe(20)
    request('/reset',dict(email='alpha@example.invalid',password=new,recovery='incorrect'),status=401)
    request('/reset',dict(email='alpha@example.invalid',password=new,recovery=code))
    request('/api',cookie=a,status=403)
    request('/reset',dict(email='alpha@example.invalid',password=password,recovery=code),status=401)
    request('/login',dict(email='alpha@example.invalid',password=password),status=401)
    fresh=request('/login',dict(email='alpha@example.invalid',password=new))
    assert not get(fresh)['secured'] and len(get(fresh)['plan'])==21
    print('PASS password reset, code consumed, sessions revoked, data preserved')
