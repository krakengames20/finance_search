# Exercise the exact production SQL gate with competing callers and flexible branch usage.
import sqlite3,re,tempfile,concurrent.futures,pathlib
root=pathlib.Path(__file__).parents[1]
with tempfile.TemporaryDirectory() as temp:
 path=temp+'/ledger.sqlite'
 c=sqlite3.connect(path)
 for migration in sorted((root/'drizzle').glob('*.sql')): c.executescript(migration.read_text())
 c.execute('INSERT INTO research_settings (id,daily_cap,paused) VALUES (1,3,0)');c.commit();c.close()
 sql=re.search(r'const admitted=await db\(\).prepare\(`(.*?)`\)',(root/'lib/research-budget.ts').read_text(),re.S)[1]
 def admit(i,purpose='intake',branch=None,amount=.1,question=1):
  d=sqlite3.connect(path,timeout=10);day='2026-09-29'
  args=(str(i),day,question,branch,purpose,amount,'test','now',day,amount)
  result=d.execute(sql,args).fetchone();d.commit();d.close();return bool(result)
 # A branch already at $0.197 formerly had just $0.153 of its $0.35 quota left.
 assert admit(1,'followup',7,.197)
 assert admit(2,'followup',7,.198),'branch must borrow from the shared pool'
 # One category and branch can use most of the day, without their old fractional caps.
 for i in range(3,10): assert admit(i,'followup',7,.2)
 d=sqlite3.connect(path)
 assert d.execute('SELECT SUM(reserved) FROM budget_ledger').fetchone()[0]>1.7
 with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
  admitted=list(pool.map(lambda i:admit(i,'conclusion' if i%2 else 'intake',i%3,.07,1+i%3),range(100,180)))
 total=d.execute('SELECT SUM(reserved) FROM budget_ledger').fetchone()[0]
 assert 2.9<total<=3,total
 assert any(admitted) and not all(admitted)
 d.execute('UPDATE research_settings SET paused=1');d.commit()
 assert not admit(200,amount=.001)
 d.execute('UPDATE research_settings SET paused=0,daily_cap=.1');d.commit()
 assert not admit(201,amount=.001)
 # Unknown billing stays committed. Settled calls release only the unused reservation.
 d.execute("UPDATE research_settings SET daily_cap=3")
 d.execute("UPDATE budget_ledger SET status='uncertain',charged=reserved");d.commit()
 assert not admit(202,amount=.2)
 d.execute("UPDATE budget_ledger SET status='settled',charged=.001 WHERE id='1'");d.commit()
 assert admit(203,amount=.1)
 print('PASS: branch borrowing, flexible categories, atomic shared cap across workspaces, pause, lower cap, uncertain usage and settlement')
