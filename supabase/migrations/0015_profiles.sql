-- 0015 — 회원 정보: 기본 배송지와 새 상품 소식 동의
--
-- 전에는 배송지를 **주문마다** 받고, 다음 주문서에는 지난 주문의 배송지를
-- 꺼내 채웠다. 2026-12-05 홍설아가 바꿨다 —
--
--   · 처음 주문할 때 넣은 연락처·배송지를 **기본 배송지로 저장**한다
--   · 새 상품 소식(마케팅) 동의는 **한 번 묻고 저장**한다. 이미 답한 사람에게는
--     주문서에서 다시 묻지 않고, 내 정보에서 바꾼다
--
-- 로그인은 그대로 최소한이다(구글·카카오의 이메일·이름). 여기 적는 것은
-- 손님이 주문서에서 직접 넣은 것뿐이다.
--
-- ## 지우는 길
--
-- `on delete cascade` — 탈퇴하면(auth 계정 삭제) 이 줄도 같이 지워진다.
-- 주문의 배송지는 `0010` 이 따로 비운다.
--
-- ⚠️ 다시 실행해도 된다 (schema.md 7-8절).

create table if not exists profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,

  -- 기본 배송지. 다 비어 있으면 저장하지 않은 것이다
  ship_name           text check (char_length(ship_name) <= 40),
  ship_phone          text check (char_length(ship_phone) <= 20),
  ship_zipcode        text check (char_length(ship_zipcode) <= 10),
  ship_address        text check (char_length(ship_address) <= 200),
  ship_address_detail text check (char_length(ship_address_detail) <= 100),
  -- 배송 메모. 고른 문구 또는 직접 쓴 문구. 다음 주문서에서 미리 골라 둔다
  ship_memo           text check (char_length(ship_memo) <= 100),

  -- 새 상품 소식 수신. **null = 아직 묻지 않았다.** 주문서는 null 일 때만 묻는다
  marketing_agreed    boolean,
  -- 마지막으로 답을 정한 때. 동의·철회 시각을 남겨야 한다(정보통신망법 50조)
  marketing_decided_at timestamptz,

  updated_at timestamptz not null default now()
);

alter table profiles enable row level security;

-- **자기 것만** 보고 쓴다. 지우는 정책은 두지 않는다 — 비울 때는 칸을 null 로
-- 고치고, 줄은 탈퇴할 때 cascade 로만 사라진다
drop policy if exists profiles_own_select on profiles;
create policy profiles_own_select on profiles
  for select to authenticated using (user_id = auth.uid());

drop policy if exists profiles_own_insert on profiles;
create policy profiles_own_insert on profiles
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists profiles_own_update on profiles;
create policy profiles_own_update on profiles
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 관리자는 배송 문의에 답하려면 볼 수 있어야 한다. 쓰지는 않는다
drop policy if exists profiles_admin_select on profiles;
create policy profiles_admin_select on profiles
  for select to authenticated using (is_admin());

revoke all on profiles from anon;
grant select, insert, update on profiles to authenticated;
