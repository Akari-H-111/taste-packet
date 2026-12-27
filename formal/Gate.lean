import Std

namespace Gate

abbrev Card := Fin 5

inductive Phase where
  | ready
  | loading
  | failed
  | opened (ids : List Card)

structure Choice where
  selected : List Card := []
  phase : Phase := .ready
  serial : Nat := 0

structure Review where
  choice : Choice := {}
  proposed : List Card := []

inductive Action where
  | toggle (id : Card)
  | propose (ids : List Card)
  | clear
  | reveal
  | finish (serial : Nat) (result : Option (List Card))

private def member (id : Card) : (ids : List Card) → Decidable (id ∈ ids)
  | [] => isFalse (fun h => nomatch h)
  | x :: xs =>
    if eq : id = x then isTrue (eq.symm ▸ List.Mem.head xs)
    else match member id xs with
      | isTrue h => isTrue (.tail _ h)
      | isFalse h => isFalse (by
          intro m
          cases m with
          | head => exact eq rfl
          | tail _ t => exact h t)

def remove (id : Card) : List Card → List Card
  | [] => []
  | x :: xs => if x = id then xs else x :: remove id xs

def toggle (ids : List Card) (id : Card) : List Card :=
  let _ := member id ids
  if id ∈ ids then remove id ids else ids ++ [id]

def request (c : Choice) : List Card :=
  match c.phase with
  | .ready => c.selected
  | .loading => []
  | .failed => c.selected
  | .opened _ => []

def advance (c : Choice) : Action → Choice
  | .toggle id => { selected := toggle c.selected id, serial := c.serial + 1 }
  | .clear => { serial := c.serial + 1 }
  | .propose _ => c
  | .reveal =>
    if request c = [] then c else { c with phase := .loading, serial := c.serial + 1 }
  | .finish n result =>
    match c.phase with
    | .loading =>
      if n = c.serial then
        if result = some c.selected then { c with phase := .opened c.selected }
        else { c with phase := .failed }
      else c
    | .ready => c
    | .failed => c
    | .opened _ => c

def step (r : Review) (a : Action) : Review :=
  { choice := advance r.choice a
    proposed := match a with
      | .clear => []
      | .propose ids => if ids.Nodup then ids else r.proposed
      | .toggle _ => r.proposed
      | .reveal => r.proposed
      | .finish _ _ => r.proposed }

def Choice.Valid (c : Choice) : Prop :=
  c.selected.Nodup ∧ match c.phase with
    | .ready => True
    | .loading | .failed => c.selected ≠ []
    | .opened ids => c.selected ≠ [] ∧ ids = c.selected

theorem erase_subset (ids : List Card) (id : Card) : (remove id ids).Sublist ids := by
  induction ids with
  | nil => exact .slnil
  | cons x xs ih =>
    change (if x = id then xs else x :: remove id xs).Sublist (x :: xs)
    split
    · exact .cons _ (List.Sublist.refl _)
    · exact .cons_cons _ ih

theorem appended (x id : Card) (ids : List Card) (h : x ∈ ids ++ [id]) :
    x ∈ ids ∨ x = id := by
  induction ids with
  | nil =>
    cases h with
    | head => exact .inr rfl
    | tail _ m => cases m
  | cons y ys ih =>
    cases h with
    | head => exact .inl (.head _)
    | tail _ m => exact (ih m).imp_left (.tail _)

theorem add_unique (ids : List Card) (id : Card) (h : ids.Nodup) (fresh : id ∉ ids) :
    (ids ++ [id]).Nodup := by
  induction ids with
  | nil => exact .cons (fun _ m => nomatch m) .nil
  | cons x xs ih =>
    have parts := List.pairwise_cons.mp h
    refine List.Pairwise.cons ?_ (ih parts.2 (fun m => fresh (.tail _ m)))
    intro y m
    cases appended y id xs m with
    | inl old => exact parts.1 y old
    | inr eq => exact fun same => fresh ((same.trans eq) ▸ List.Mem.head xs)

theorem toggle_unique (ids : List Card) (id : Card) (h : ids.Nodup) :
    (toggle ids id).Nodup := by
  simp only [toggle]
  split
  · exact h.sublist (erase_subset _ _)
  · exact add_unique _ _ h (by assumption)

theorem request_exact (c : Choice) (h : request c ≠ []) : request c = c.selected := by
  cases c with
  | mk ids phase serial =>
    cases phase
    · rfl
    · exact False.elim (h rfl)
    · rfl
    · exact False.elim (h rfl)

theorem advance_valid (c : Choice) (a : Action) (h : c.Valid) : (advance c a).Valid := by
  cases a with
  | toggle id => exact ⟨toggle_unique _ _ h.1, trivial⟩
  | clear => exact ⟨List.nodup_nil, trivial⟩
  | propose => exact h
  | reveal =>
    simp only [advance]
    split
    · exact h
    · rename_i nonempty
      exact ⟨h.1, (request_exact c nonempty) ▸ nonempty⟩
  | finish n result =>
    cases hp : c.phase with
    | loading =>
      have nonempty := h.2
      rw [hp] at nonempty
      simp only [advance, hp]
      split
      · split
        · exact ⟨h.1, nonempty, rfl⟩
        · exact ⟨h.1, nonempty⟩
      · exact h
    | _ => simpa only [advance, hp] using h

def Review.Valid (r : Review) : Prop := r.choice.Valid ∧ r.proposed.Nodup

theorem invariant (trace : List Action) (r : Review) (h : r.Valid) :
    (trace.foldl step r).Valid := by
  induction trace generalizing r with
  | nil => exact h
  | cons a rest ih =>
    apply ih
    refine ⟨advance_valid _ _ h.1, ?_⟩
    cases a <;> first | exact h.2 | exact List.nodup_nil | simp only [step]
    split
    · assumption
    · exact h.2

theorem from_empty (trace : List Action) : (trace.foldl step {}).Valid :=
  invariant trace {} ⟨⟨List.nodup_nil, trivial⟩, List.nodup_nil⟩

def keep : Action → Bool
  | .propose _ => false
  | .toggle _ => true
  | .clear => true
  | .reveal => true
  | .finish _ _ => true

theorem erase_proposals (trace : List Action) (r : Review) :
    (trace.foldl step r).choice = (trace.filter keep).foldl advance r.choice := by
  induction trace generalizing r with
  | nil => rfl
  | cons a rest ih =>
    exact Eq.trans (ih (step r a)) (by cases a <;> rfl)

theorem stale_ignored (r : Review) (n : Nat) (answer : Option (List Card))
    (h : n ≠ r.choice.serial) : step r (.finish n answer) = r := by
  cases hp : r.choice.phase <;> rw [step, advance, hp] <;> try rfl
  exact congrArg (fun c => Review.mk c r.proposed) (ite_eq_right h)

theorem serial_mono (trace : List Action) (r : Review) :
    r.choice.serial ≤ (trace.foldl step r).choice.serial := by
  induction trace generalizing r with
  | nil => exact Nat.le_refl _
  | cons a rest ih =>
    apply Nat.le_trans _ (ih (step r a))
    cases a <;> simp only [step, advance]
    all_goals repeat first | exact Nat.le_refl _ | exact Nat.le_succ _ | split

theorem selection_invalidates (r : Review) (a : Action)
    (h : a = .clear ∨ ∃ id, a = .toggle id)
    (trace : List Action) (answer : Option (List Card)) :
    let next := trace.foldl step (step r a)
    step next (.finish r.choice.serial answer) = next :=
  by
    have newer : r.choice.serial < (step r a).choice.serial := by
      rcases h with h | ⟨id, h⟩ <;> subst a <;> exact Nat.lt_succ_self _
    exact stale_ignored _ _ _ (Nat.ne_of_lt (Nat.lt_of_lt_of_le newer (serial_mono _ _)))

theorem commit_iff (c : Choice) (h : c.phase = .loading) (n : Nat)
    (answer : Option (List Card)) (ids : List Card) :
    (advance c (.finish n answer)).phase = .opened ids ↔
      n = c.serial ∧ answer = some c.selected ∧ ids = c.selected := by
  simp only [advance, h]
  split
  · rename_i live
    split
    · rename_i ok
      exact ⟨fun eq => ⟨live, ok, (Phase.opened.inj eq).symm⟩, fun h => congrArg _ h.2.2.symm⟩
    · rename_i bad
      exact ⟨(fun eq => nomatch eq), fun h => False.elim (bad h.2.1)⟩
  · rename_i stale
    rw [h]
    exact ⟨(fun eq => nomatch eq), fun h => False.elim (stale h.1)⟩

theorem repeat_reveal (c : Choice) (h : c.phase = .loading ∨ ∃ ids, c.phase = .opened ids) :
    advance c .reveal = c := by
  have noRequest : request c = [] := by
    rcases h with h | ⟨_, h⟩ <;> rw [request, h] <;> rfl
  exact ite_eq_left noRequest


end Gate

#print axioms Gate.erase_subset
#print axioms Gate.appended
#print axioms Gate.add_unique
#print axioms Gate.toggle_unique
#print axioms Gate.request_exact
#print axioms Gate.advance_valid
#print axioms Gate.invariant
#print axioms Gate.from_empty
#print axioms Gate.erase_proposals
#print axioms Gate.stale_ignored
#print axioms Gate.serial_mono
#print axioms Gate.selection_invalidates
#print axioms Gate.commit_iff
#print axioms Gate.repeat_reveal

open Gate

def allQueues : Nat → List Card → List (List Card)
  | 0, _ => [[]]
  | n + 1, cards => [] :: cards.flatMap fun id =>
      (allQueues n (cards.erase id)).map (id :: ·)

def digits (ids : List Card) : String :=
  String.join (ids.map fun i => toString (i.val + 1))

def snapshot (r : Review) : String :=
  let status := match r.choice.phase with
    | .loading => "L"
    | .failed => "E"
    | .ready => "-"
    | .opened ids => digits ids
  s!"{digits r.choice.selected}/{digits r.proposed}/{status}"

def main : IO Unit := do
  let cards := List.finRange 5
  let queues := allQueues 5 cards
  for ids in queues do
    let base := (ids.map Action.toggle).foldl step {}
    for proposal in queues do
      let ready := step base (.propose proposal)
      let pending := step ready .reveal
      let opened := step pending (.finish pending.choice.serial (some ids))
      IO.println s!"{snapshot ready} {digits (request ready.choice)} {snapshot pending} {snapshot opened}"
    if !ids.isEmpty then
      for id in cards do
        let pending := step base .reveal
        let changed := step pending (.toggle id)
        let next := step (step changed (.toggle id)) .reveal
        let stale := step next (.finish pending.choice.serial (some ids))
        let failed := step stale (.finish next.choice.serial none)
        let retry := step failed .reveal
        let opened := step retry (.finish retry.choice.serial (some retry.choice.selected))
        IO.println (String.intercalate " " ([changed, stale, failed, retry, opened, step opened .clear].map snapshot))
