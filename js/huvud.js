// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { startaSkarm } from './karna/skarm.js';

import { registrera, startaRegister } from './karna/register.js';
import { startaAtgarder } from './karna/atgarder.js';
import samling from './komponenter/samling.js';
import bildspel from './komponenter/bildspel.js';
import lupp from './komponenter/lupp.js';
import navigator from './komponenter/navigator.js';
import navyta from './komponenter/navyta.js';
import { startaTextur } from './komponenter/textur.js';

registrera([navyta, samling, bildspel, lupp, navigator]);
startaSkarm();
startaRegister();
startaAtgarder();
startaTextur();
