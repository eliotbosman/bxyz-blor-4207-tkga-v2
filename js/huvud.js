// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { startaSkarm } from './karna/skarm.js';

import { registrera, startaRegister } from './karna/register.js';
import { startaAtgarder } from './karna/atgarder.js';
import samling from './komponenter/samling.js';
import bildspel from './komponenter/bildspel.js';
import navigator from './komponenter/navigator.js';
import navyta from './komponenter/navyta.js';
import markor from './komponenter/markor.js';
import skena from './komponenter/skena.js';
import natverk from './komponenter/natverk.js';
import spridning from './komponenter/spridning.js';
import framkallning from './komponenter/framkallning.js';
import projektlista from './komponenter/projektlista.js';
import { startaTextur } from './komponenter/textur.js';

registrera([navyta, skena, markor, framkallning, natverk, spridning, projektlista, samling, bildspel, navigator]);
startaSkarm();
startaRegister();
startaAtgarder();
startaTextur();
