
create table teams(id int primary key, country text not null unique);
create table matches(id int primary key, played_on date not null);
create table players(id int primary key, name text not null, member_of int not null references teams, birthday date not null, position text not null);
create table involves(match int references matches, team int references teams, is_home boolean not null, primary key(match,team),unique(match,is_home));
create table goals(id int primary key, scored_in int not null references matches, scored_by int not null references players, time_scored int not null);
create table cards(id int primary key, given_in int not null references matches, given_to int not null references players, card_type text not null);
