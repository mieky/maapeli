import { countries } from '.';

/** Too small or too scattered on this map for the outline to tell anything: under 45 points in the largest part. */
const SHAPELESS = new Set('TV VA MC SM MT SC NR SG BB GD DM LC VC FM ST AG MH PW BH MV KN WS CV KM KI LI TO AD MU SB VU TT BS QA SZ BN PS'.split(' '));
/** Outlines that one remembers, or that are often seen: the easy level begins with these. */
const FAMOUS = new Set('IT FR ES PT GB IE IS NO SE FI DK DE GR TR JP IN CN RU AU NZ US CA MX CU BR AR CL PE EG ZA MG SO TH VN KR ID PH'.split(' '));

export const withShape = countries.filter((c) => !SHAPELESS.has(c.id)).map((c) => ({ id: c.id, region: c.region, easy: FAMOUS.has(c.id) }));
