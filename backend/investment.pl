%%  ============================================================
%%  Intelligent Investment Advisory Expert System
%%  Knowledge Base: investment.pl
%%  Language: SWI-Prolog
%%  ============================================================
%%
%%  This expert system uses rule-based inference to:
%%    1. Classify investor type from user profile
%%    2. Recommend portfolio allocations
%%    3. Recommend sectors
%%    4. Detect risky/imbalanced portfolios
%%    5. Explain recommendations in natural language
%%
%%  ============================================================

:- module(investment, [
    analyze_investor/9,
    investor_type/2,
    portfolio_allocation/2,
    sector_recommendations/2,
    generate_warnings/2,
    generate_explanation/2,
    risk_score/2
]).

%%  ============================================================
%%  SECTION 1: RISK SCORE CALCULATION
%%  ============================================================

%% risk_score(+Profile, -Score)
%% Calculates total risk score (0-100) from investor profile

risk_score(Profile, Score) :-
    profile_field(Profile, risk_appetite, RiskAppetite),
    profile_field(Profile, investment_horizon, Horizon),
    profile_field(Profile, monthly_income, Income),
    profile_field(Profile, investment_goal, Goal),
    profile_field(Profile, volatility_tolerance, Volatility),
    profile_field(Profile, experience_level, Experience),
    profile_field(Profile, preferred_type, PrefType),

    risk_appetite_score(RiskAppetite, RS),
    horizon_score(Horizon, HS),
    income_score(Income, IS),
    goal_score(Goal, GS),
    volatility_score(Volatility, VS),
    experience_score(Experience, ES),
    type_score(PrefType, TS),

    RawScore is RS + HS + IS + GS + VS + ES + TS,
    Score is min(100, max(0, RawScore)).

%% Helper: safely get a field from a profile list
profile_field(Profile, Key, Value) :-
    member(Key=Value, Profile), !.
profile_field(_, _, unknown).

%% --- Risk Appetite (0-20 points) ---
risk_appetite_score(low,    5).
risk_appetite_score(medium, 12).
risk_appetite_score(high,   20).
risk_appetite_score(_,      10).

%% --- Investment Horizon (0-20 points) ---
horizon_score(short_term,  3).
horizon_score(medium_term, 10).
horizon_score(long_term,   20).
horizon_score(_,           10).

%% --- Monthly Income (0-15 points) ---
income_score(below_30k,   3).
income_score(from_30_to_60k, 7).
income_score(from_60_to_100k, 10).
income_score(above_100k,  15).
income_score(_,            7).

%% --- Investment Goal (0-15 points) ---
goal_score(capital_preservation, 3).
goal_score(regular_income,       6).
goal_score(wealth_accumulation,  10).
goal_score(aggressive_growth,    15).
goal_score(_,                    8).

%% --- Volatility Tolerance (0-15 points) ---
volatility_score(low,    3).
volatility_score(medium, 8).
volatility_score(high,   15).
volatility_score(_,      8).

%% --- Experience Level (0-10 points) ---
experience_score(beginner,     2).
experience_score(intermediate, 5).
experience_score(experienced,  10).
experience_score(_,            5).

%% --- Preferred Investment Type (0-5 points) ---
type_score(safe,       1).
type_score(balanced,   3).
type_score(aggressive, 5).
type_score(_,          3).


%%  ============================================================
%%  SECTION 2: INVESTOR CLASSIFICATION
%%  ============================================================

%% investor_type(+Score, -Type)
%% Classifies investor based on calculated risk score

investor_type(Score, conservative) :-
    Score =< 30, !.

investor_type(Score, balanced) :-
    Score > 30, Score =< 52, !.

investor_type(Score, growth) :-
    Score > 52, Score =< 72, !.

investor_type(_, aggressive).


%%  ============================================================
%%  SECTION 3: PORTFOLIO ALLOCATION RULES
%%  ============================================================

%% portfolio_allocation(+InvestorType, -Allocation)
%% Returns list of asset=percentage pairs summing to 100

portfolio_allocation(conservative, [
    stocks=10,
    etfs=10,
    mutual_funds=20,
    bonds=35,
    gold=15,
    cash=10
]).

portfolio_allocation(balanced, [
    stocks=25,
    etfs=15,
    mutual_funds=20,
    bonds=20,
    gold=10,
    cash=10
]).

portfolio_allocation(growth, [
    stocks=40,
    etfs=20,
    mutual_funds=20,
    bonds=10,
    gold=5,
    cash=5
]).

portfolio_allocation(aggressive, [
    stocks=55,
    etfs=25,
    mutual_funds=10,
    bonds=5,
    gold=3,
    cash=2
]).


%%  ============================================================
%%  SECTION 4: SECTOR RECOMMENDATION RULES
%%  ============================================================

%% sector_recommendations(+Profile, -Sectors)
%% Recommends sectors based on investor preferences and type

sector_recommendations(Profile, Sectors) :-
    profile_field(Profile, sector_interest, SectorInterest),
    profile_field(Profile, investment_goal, Goal),
    profile_field(Profile, risk_appetite, Risk),
    risk_score(Profile, Score),
    investor_type(Score, Type),
    collect_sectors(Type, Risk, Goal, SectorInterest, Sectors).

collect_sectors(Type, Risk, Goal, SectorInterest, Sectors) :-
    findall(S, recommend_sector(Type, Risk, Goal, SectorInterest, S), RawSectors),
    list_to_set(RawSectors, Sectors).

%% Base sectors by investor type
recommend_sector(conservative, _, _, _, 'Government Bonds').
recommend_sector(conservative, _, _, _, 'Blue-chip Equities').
recommend_sector(conservative, _, _, _, 'Dividend Stocks').

recommend_sector(balanced, _, _, _, 'Large-cap Stocks').
recommend_sector(balanced, _, _, _, 'Index Funds').
recommend_sector(balanced, _, _, _, 'REITs').

recommend_sector(growth, _, _, _, 'Mid-cap Growth Stocks').
recommend_sector(growth, _, _, _, 'Technology Sector ETFs').
recommend_sector(growth, _, _, _, 'Healthcare Sector').

recommend_sector(aggressive, _, _, _, 'Small-cap Stocks').
recommend_sector(aggressive, _, _, _, 'Emerging Markets').
recommend_sector(aggressive, _, _, _, 'Crypto-adjacent ETFs').
recommend_sector(aggressive, _, _, _, 'High-growth Tech').

%% Additional sectors by goal
recommend_sector(_, _, regular_income, _, 'Dividend Aristocrats').
recommend_sector(_, _, regular_income, _, 'Corporate Bonds').
recommend_sector(_, _, aggressive_growth, _, 'IPOs & New Listings').
recommend_sector(_, _, wealth_accumulation, _, 'Balanced Mutual Funds').

%% Additional sectors by sector interest
recommend_sector(_, _, _, technology, 'Technology ETFs').
recommend_sector(_, _, _, technology, 'Cloud Computing Stocks').
recommend_sector(_, _, _, healthcare, 'Pharma & Biotech').
recommend_sector(_, _, _, healthcare, 'Medical Device Stocks').
recommend_sector(_, _, _, energy, 'Renewable Energy ETFs').
recommend_sector(_, _, _, energy, 'Oil & Gas Sector').
recommend_sector(_, _, _, finance, 'Banking Stocks').
recommend_sector(_, _, _, finance, 'Insurance Sector').
recommend_sector(_, _, _, real_estate, 'REITs').
recommend_sector(_, _, _, real_estate, 'Infrastructure Funds').
recommend_sector(_, _, _, commodities, 'Gold ETFs').
recommend_sector(_, _, _, commodities, 'Commodity Futures Funds').

%% High-risk specific sectors
recommend_sector(_, high, _, _, 'Derivatives & Options Funds').
recommend_sector(_, high, _, _, 'Leveraged ETFs').


%%  ============================================================
%%  SECTION 5: WARNING RULES
%%  ============================================================

%% generate_warnings(+Profile, -Warnings)
%% Detects risky or imbalanced configurations

generate_warnings(Profile, Warnings) :-
    findall(W, warning_rule(Profile, W), RawWarnings),
    list_to_set(RawWarnings, Warnings).

%% Warning: Beginner with high risk appetite
warning_rule(Profile, Warning) :-
    profile_field(Profile, experience_level, beginner),
    profile_field(Profile, risk_appetite, high),
    Warning = 'High risk appetite detected for a beginner investor. Consider starting with balanced or conservative instruments to build experience before venturing into high-risk assets.'.

%% Warning: Short-term horizon with high risk
warning_rule(Profile, Warning) :-
    profile_field(Profile, investment_horizon, short_term),
    profile_field(Profile, risk_appetite, high),
    Warning = 'Short investment horizon combined with high risk appetite is a dangerous mismatch. High-risk assets require time to recover from downturns. Consider either extending your horizon or reducing risk exposure.'.

%% Warning: Capital preservation goal with aggressive type
warning_rule(Profile, Warning) :-
    profile_field(Profile, investment_goal, capital_preservation),
    profile_field(Profile, risk_appetite, high),
    Warning = 'Goal mismatch detected: Capital preservation goals are incompatible with high risk appetite. Aggressive assets can lead to significant capital loss. Recommend re-evaluating your risk parameters.'.

%% Warning: Low income with aggressive investments
warning_rule(Profile, Warning) :-
    profile_field(Profile, monthly_income, below_30k),
    profile_field(Profile, risk_appetite, high),
    Warning = 'Limited income with high risk exposure detected. Ensure you have an emergency fund (3-6 months expenses) before investing in high-risk instruments. Protect your financial safety net first.'.

%% Warning: Low volatility tolerance with aggressive goal
warning_rule(Profile, Warning) :-
    profile_field(Profile, volatility_tolerance, low),
    profile_field(Profile, investment_goal, aggressive_growth),
    Warning = 'Contradictory profile: Low volatility tolerance with aggressive growth goal. Aggressive growth assets are inherently volatile. You may experience significant stress during market corrections.'.

%% Warning: Aggressive investor with short term
warning_rule(Profile, Warning) :-
    risk_score(Profile, Score),
    investor_type(Score, aggressive),
    profile_field(Profile, investment_horizon, short_term),
    Warning = 'Aggressive portfolio allocation over a short time horizon significantly increases drawdown risk. Aggressive strategies typically need 5+ years to deliver superior risk-adjusted returns.'.

%% Warning: No diversification awareness (safe type, single sector focus)
warning_rule(Profile, Warning) :-
    profile_field(Profile, sector_interest, technology),
    profile_field(Profile, preferred_type, aggressive),
    Warning = 'Concentration risk: Heavy technology sector focus with aggressive allocation may lead to portfolio over-concentration. Consider diversifying across 3+ sectors to manage systemic risk.'.


%%  ============================================================
%%  SECTION 6: EXPLANATION ENGINE
%%  ============================================================

%% generate_explanation(+Profile, -Explanations)
%% Generates human-readable explanation of the recommendation

generate_explanation(Profile, Explanations) :-
    risk_score(Profile, Score),
    investor_type(Score, Type),
    portfolio_allocation(Type, Allocation),
    findall(E, explanation_rule(Profile, Score, Type, Allocation, E), Explanations).

%% Explain investor classification
explanation_rule(Profile, Score, Type, _, Explanation) :-
    profile_field(Profile, risk_appetite, Risk),
    profile_field(Profile, investment_horizon, Horizon),
    type_label(Type, TypeLabel),
    format(atom(Explanation),
        'Your overall risk score is ~w/100. Based on your ~w risk appetite and ~w investment horizon, you have been classified as a ~w investor.',
        [Score, Risk, Horizon, TypeLabel]).

%% Explain portfolio focus
explanation_rule(_, _, conservative, _, 'Conservative portfolios emphasize capital preservation through government bonds, blue-chip equities, and gold. These assets provide stability with moderate returns (6-9% annually) and protect against significant downturns.').

explanation_rule(_, _, balanced, _, 'Balanced portfolios distribute risk across growth assets and stable instruments. This strategy targets 9-13% annual returns while maintaining diversification across asset classes.').

explanation_rule(_, _, growth, _, 'Growth portfolios favor equities and ETFs to maximize long-term capital appreciation. With a longer time horizon, temporary volatility can be absorbed, targeting 13-18% annual returns.').

explanation_rule(_, _, aggressive, _, 'Aggressive portfolios concentrate in high-growth stocks and emerging market ETFs. This approach accepts high short-term volatility in exchange for potential 18%+ annual returns over extended periods.').

%% Explain based on goal
explanation_rule(Profile, _, _, _, Explanation) :-
    profile_field(Profile, investment_goal, Goal),
    goal_explanation(Goal, GoalExpl),
    format(atom(Explanation), 'Investment Goal: ~w', [GoalExpl]).

goal_explanation(capital_preservation, 'Your goal of capital preservation prioritizes protecting your principal over growth. Lower-risk instruments have been weighted accordingly.').
goal_explanation(regular_income, 'Your regular income goal is addressed by including dividend stocks, bonds, and income-generating instruments in your portfolio.').
goal_explanation(wealth_accumulation, 'Wealth accumulation over time is best served by diversified equity exposure with reinvestment of dividends and capital gains.').
goal_explanation(aggressive_growth, 'Aggressive growth targets maximum capital appreciation. Your portfolio is weighted heavily towards high-beta equities and growth ETFs.').

%% Explain experience consideration
explanation_rule(Profile, _, _, _, Explanation) :-
    profile_field(Profile, experience_level, Experience),
    experience_explanation(Experience, ExpExpl),
    atom_concat('Experience Level: ', ExpExpl, Explanation).

experience_explanation(beginner, 'As a beginner, the system has included more index funds and ETFs which provide instant diversification and are easier to manage than individual stocks.').
experience_explanation(intermediate, 'Your intermediate experience level allows for a mix of ETFs and selected individual equities. Consider learning technical analysis to enhance stock selection.').
experience_explanation(experienced, 'Your experience allows for more sophisticated instruments including sector ETFs, individual growth stocks, and tactical allocation shifts.').

%% Explain diversification score
explanation_rule(_, _, Type, Allocation, Explanation) :-
    length(Allocation, NumAssets),
    diversification_rating(NumAssets, Rating),
    type_label(Type, TypeLabel),
    format(atom(Explanation),
        'Diversification: Your ~w portfolio spans ~w asset classes, achieving a ~w diversification rating.',
        [TypeLabel, NumAssets, Rating]).

diversification_rating(N, 'Excellent') :- N >= 5, !.
diversification_rating(N, 'Good')      :- N >= 3, !.
diversification_rating(_, 'Needs Improvement').

type_label(conservative, 'Conservative').
type_label(balanced,     'Balanced').
type_label(growth,       'Growth').
type_label(aggressive,   'Aggressive').


%%  ============================================================
%%  SECTION 7: MAIN ANALYSIS PREDICATE
%%  ============================================================

%% analyze_investor/9
%% Main entry point called from Node.js
%%
%% analyze_investor(
%%   +RiskAppetite, +Horizon, +Income, +Goal,
%%   +SectorInterest, +Volatility, +Experience, +PrefType,
%%   -Result
%% )

analyze_investor(RiskAppetite, Horizon, Income, Goal,
                 SectorInterest, Volatility, Experience, PrefType,
                 Result) :-

    Profile = [
        risk_appetite=RiskAppetite,
        investment_horizon=Horizon,
        monthly_income=Income,
        investment_goal=Goal,
        sector_interest=SectorInterest,
        volatility_tolerance=Volatility,
        experience_level=Experience,
        preferred_type=PrefType
    ],

    risk_score(Profile, Score),
    investor_type(Score, InvestorType),
    portfolio_allocation(InvestorType, Allocation),
    sector_recommendations(Profile, Sectors),
    generate_warnings(Profile, Warnings),
    generate_explanation(Profile, Explanations),

    type_label(InvestorType, TypeLabel),

    Result = result(
        score=Score,
        investor_type=TypeLabel,
        allocation=Allocation,
        sectors=Sectors,
        warnings=Warnings,
        explanations=Explanations
    ).

%% EOF
