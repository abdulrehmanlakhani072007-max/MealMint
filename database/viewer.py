"""Read-only SQLite table browser for the classroom."""
import sqlite3
from pathlib import Path

path = Path(__file__).with_name('accounts.sqlite').resolve()
db = sqlite3.connect(path.as_uri()+'?mode=ro',uri=True)
tables = ['pantry','plan','cart','ingredients','recipes','requirements']
selection = 0
while True:
    print('\nMealMint    |    accounts.sqlite    |    Read only')
    print('   '.join(f'{i+1} {name}' for i,name in enumerate(tables)))
    name = tables[selection]
    sql = 'SELECT * FROM '+name+' ORDER BY 1'
    if name=='recipes':
        sql = 'SELECT name,category,minutes FROM recipes ORDER BY name'
    print('\n'+sql)
    cursor = db.execute(sql)
    rows = [[col[0] for col in cursor.description]]+[list(map(str,r)) for r in cursor]
    widths = [max(map(len,column)) for column in zip(*rows)]
    for row in rows:
        print('  |  '.join(value.ljust(width) for value,width in zip(row,widths)))
    print(len(rows)-1,'records')
    if selection==1:
        print('Day 0 is Monday. Meals 0, 1 and 2 are breakfast, lunch and dinner.')
    if selection==3:
        print('Rates are PKR per kg, litre, piece or slice. Quantities use g, ml, pc or slice.')
    answer = input('1-6 for table, Enter to refresh, Q to exit > ').strip()
    if answer.lower()=='q':
        break
    if answer in list('123456'):
        selection = int(answer)-1
db.close()
