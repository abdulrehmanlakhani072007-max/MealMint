"""Run from project root with python test_accounts.py. Uses a disposable database."""
import os, tempfile, json, io, time, secrets
from pathlib import Path
from contextlib import closing
from wsgiref.util import setup_testing_defaults
with tempfile.TemporaryDirectory() as temp:
    os.environ['MEAL_DB']=str(Path(temp)/'test.sqlite')
    os.environ['MEAL_ORIGIN']='https://example.test'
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
    password=secrets.token_urlsafe(20)
    a,b=[request('/signup',dict(username=n,password=password)) for n in ['alpha','beta']]
    request('/api',dict(action='stock',name='Rice',quantity=150),a)
    request('/api',dict(action='plan',slot='0-1',recipe='Chicken biryani'),a)
    data=request('/api',dict(action='add'),a)
    assert data['list']['Rice']==50 and data['cart']
    other=request('/api',cookie=b)
    assert not any(other[t] for t in ['plan','pantry','cart'])
    assert request('/api',dict(action='buy'),a)['list']=={}
    assert not request('/api',cookie=b)['pantry']
    request('/api',dict(action='price',name='Rice',quantity=1),a,403)
    request('/admin/data',cookie=a,status=403)
    request('/api',dict(action='buy'),a,403,'https://other.test')
    request('/logout',{},a)
    request('/api',cookie=a,status=403)
    a=request('/login',dict(username='alpha',password=password))
    assert request('/api',cookie=a)['plan']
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
    request('/admin/logout',{},admin)
    request('/server/data',cookie=admin,status=403)
    for i in range(8):
        request('/login',dict(username='alpha',password='invalid'),status=401)
    request('/login',dict(username='alpha',password='invalid'),status=429)
    print('PASS: accounts, isolation, weekly shopping, permissions, origin, MFA, logout, throttling')
