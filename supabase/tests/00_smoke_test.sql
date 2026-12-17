begin;
select plan(1);

-- Given the local stack, Then the public schema exists
select has_schema('public', 'the public schema exists');

select * from finish();
rollback;
