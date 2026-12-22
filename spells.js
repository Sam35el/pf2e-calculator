const SPELLS = [
  // ===== Бард =====
  { id: 'f-bard-courageous-anthem', name: 'Песнь отваги', class: 'bard', level: 1, type: 'focus', trad: 'occult', desc: 'Композиция: +1 к атаке и урону союзников.' },
  { id: 'f-bard-counter-performance', name: 'Контрисполнение', class: 'bard', level: 1, type: 'focus', trad: 'occult', desc: 'Реакция против слуха/зрения.' },
  { id: 'f-bard-hymn-healing', name: 'Гимн исцеления', class: 'bard', level: 1, type: 'focus', trad: 'occult', desc: 'Быстрое исцеление союзника.' },
  { id: 'f-bard-lingering-composition', name: 'Продолжительная композиция', class: 'bard', level: 1, type: 'focus', trad: 'occult', desc: 'Продление композиции.' },
  { id: 'f-bard-uplifting-overture', name: 'Песнь мастерства', class: 'bard', level: 1, type: 'focus', trad: 'occult', desc: 'Бонус к проверке навыка.' },

  // ===== Жрец (домены, примеры) =====
  { id: 'f-cleric-healers-blessing', name: 'Благословение целителя', class: 'cleric', level: 1, type: 'focus', trad: 'divine', desc: '+2 к лечению.' },
  { id: 'f-cleric-weapon-surge', name: 'Усиление оружия', class: 'cleric', level: 1, type: 'focus', trad: 'divine', desc: '+1 к урону оружием.' },
  { id: 'f-cleric-fire-ray', name: 'Огненный луч', class: 'cleric', level: 1, type: 'focus', trad: 'divine', desc: 'Дистанционная атака огнём.' },
  { id: 'f-cleric-touch-obedience', name: 'Подавляющее прикосновение', class: 'cleric', level: 1, type: 'focus', trad: 'divine', desc: 'Штраф к Воле цели.' },
  { id: 'f-cleric-protectors-sacrifice', name: 'Жертва защитника', class: 'cleric', level: 1, type: 'focus', trad: 'divine', desc: 'Принять урон союзника.' },

  // ===== Друид (ордена) =====
  { id: 'f-druid-tempest-surge', name: 'Грозовой разряд', class: 'druid', level: 1, type: 'focus', trad: 'primal', desc: 'Орден бури: урон электричеством.' },
  { id: 'f-druid-untamed-shift', name: 'Дикая метаморфоза', class: 'druid', level: 1, type: 'focus', trad: 'primal', desc: 'Дикий орден: частичная трансформация.' },
  { id: 'f-druid-untamed-form', name: 'Дикий облик', class: 'druid', level: 1, type: 'focus', trad: 'primal', desc: 'Дикий орден: полная форма зверя.' },
  { id: 'f-druid-heal-animal', name: 'Излечение животного', class: 'druid', level: 1, type: 'focus', trad: 'primal', desc: 'Орден зверя: лечение компаньона.' },
  { id: 'f-druid-cornucopia', name: 'Рог изобилия', class: 'druid', level: 1, type: 'focus', trad: 'primal', desc: 'Орден листа: еда и временные ПЗ.' },

  // ===== Следопыт =====
  { id: 'f-ranger-gravity-weapon', name: 'Гравитационное оружие', class: 'ranger', level: 1, type: 'focus', trad: 'primal', desc: 'Доп. урон оружием.' },
  { id: 'f-ranger-heal-companion', name: 'Излечение верного зверя', class: 'ranger', level: 1, type: 'focus', trad: 'primal', desc: 'Лечение компаньона.' },
  { id: 'f-ranger-magic-hide', name: 'Магическая шкура', class: 'ranger', level: 1, type: 'focus', trad: 'primal', desc: 'Бонус к КБ компаньона.' },

  // ===== Монах (если взята «Заклинания ци») =====
  { id: 'f-monk-inner-upheaval', name: 'Внутренняя буря', class: 'monk', level: 1, type: 'focus', trad: 'occult', desc: 'Урон/эффект вокруг.' },
  { id: 'f-monk-qi-rush', name: 'Рывок ци', class: 'monk', level: 1, type: 'focus', trad: 'occult', desc: 'Ускорение перемещения.' },

  // ===== Ведьма: фокусы-наговоры (free — не тратят ФП) =====
  { id: 'f-witch-spirit-object', name: 'Духовный объект', class: 'witch', level: 1, type: 'focus', free: true, hex: true, trad: 'varies', desc: 'Баба-яга. 1 действ., 30 фт, 1 предмет весом ≤1, 1 мин: оживляет предмет (шаг 25 фт), Удар (2d4) или Перемещение по команде.' },
  { id: 'f-witch-shroud-of-night', name: 'Покров ночи', class: 'witch', level: 1, type: 'focus', free: true, hex: true, trad: 'occult', desc: 'Беззвёздная тень. 30 фт, 1 существо, Воля, поддерж. до 1 мин: провал — яркий свет считается тусклым, существа — плохо видимыми.' },
  { id: 'f-witch-evil-eye', name: 'Сглаз', class: 'witch', level: 1, type: 'focus', free: true, hex: true, trad: 'occult', desc: 'Горечь. 30 фт, 1 существо, Воля, поддерж. до 1 мин: провал — тошнота 1 (2 при критпровале), не снижается ниже 1.' },
  { id: 'f-witch-information-overload', name: 'Информационная перегрузка', class: 'witch', level: 1, type: 'focus', free: true, hex: true, trad: 'occult', desc: 'Кобисларни. 30 фт, 1 существо, Воля, поддерж. до 1 мин: провал — ошеломление 1 (2 при критпровале).' },
  { id: 'f-witch-buzzing-bites', name: 'Жужжащие укусы', class: 'witch', level: 1, type: 'focus', free: true, hex: true, trad: 'primal', desc: 'Комариная ведьма. 30 фт, 1 существо, Стойкость, поддерж. до 1 мин: 1d4 колющего; при критпровале — двойной урон и тошнота 1.' },
  { id: 'f-witch-clinging-ice', name: 'Липкий лёд', class: 'witch', level: 1, type: 'focus', free: true, hex: true, trad: 'primal', desc: 'Молчание снегов. 30 фт, 1 существо, Реакция, поддерж. до 1 мин: 1d4 холодом и штраф к скоростям (−5/ −10 фт).' },
  { id: 'f-witch-pact-broker', name: 'Посредник договора', class: 'witch', level: 1, type: 'focus', free: true, hex: true, trad: 'occult', desc: 'Незримый посредник. 30 фт, 1 существо, Воля, поддерж. до 1 мин: провал — 2d4 ментального и −1 к атакам/урону против вас и союзников.' },
  { id: 'f-witch-discern-secrets', name: 'Выявление тайн', class: 'witch', level: 1, type: 'focus', free: true, hex: true, trad: 'arcane', desc: 'Носитель писания. 30 фт, 1 существо, поддерж. до 1 мин: цель получает +1 к Поиску/Проницательности/Вспомнить информацию свободным действием.' },
  { id: 'f-witch-trade-death-for-life', name: 'Обмен смерти на жизни', class: 'witch', level: 1, type: 'focus', free: true, hex: true, trad: 'divine', desc: 'Парадокс противоположностей. 30 фт, 1 существо, Стойкость, поддерж. до 1 мин: 1d4 урона пустотой; союзник получает быстрое исцеление 1.' },
  { id: 'f-witch-scroungers-glee', name: 'Радость падальщика', class: 'witch', level: 1, type: 'focus', free: true, hex: true, trad: 'primal', desc: 'Пожиратель разложения. 30 фт, 1 существо, Воля, поддерж. до 1 мин: провал — испуг 1 (2 при критпровале); Прекращение после крита союзника лечит 1d4 ПЗ.' },
  { id: 'f-witch-sting-of-the-sea', name: 'Жало моря', class: 'witch', level: 1, type: 'focus', free: true, hex: true, trad: 'primal', desc: 'Рябь в глубине. 30 фт, 1 существо, Стойкость, поддерж. до 1 мин: успех — −2 к зрительному Вниманию; провал — растерянность; критпровал — слепота.' },
  { id: 'f-witch-wilding-word', name: 'Дикое слово', class: 'witch', level: 1, type: 'focus', free: true, hex: true, trad: 'primal', desc: 'Служитель природы. 30 фт, 1 существо, Воля, поддерж. до 1 мин: успех — −2 к вредящим вам проверкам; провал/ критпровал — ещё и тошнота при нанесении урона.' },
  { id: 'f-witch-nudge-fate', name: 'Направление судьбы', class: 'witch', level: 1, type: 'focus', free: true, hex: true, trad: 'occult', desc: 'Ткач судеб. 30 фт, 1 существо, 1 мин: бонус +1, который мог бы изменить исход проверки, применяется задним числом; затем заклинание завершается.' },
  { id: 'f-witch-share-vision', name: 'Разделить зрение', class: 'witch', level: 1, type: 'focus', free: true, hex: true, trad: 'divine', desc: 'Хор единства. 30 фт, 1 согласное существо, 10 мин: общий обзор и чувства; +2 к Вниманию; состояния слепоты/растерянности передаются обоим.' },
  { id: 'f-witch-stoke-the-heart', name: 'Сердечный пламень', class: 'witch', level: 1, type: 'focus', free: true, hex: true, trad: 'divine', desc: 'Хранитель пламени веры. 30 фт, 1 существо, поддерж. до 1 мин: +2 к броскам урона (+1 за каждые +2 повышения).' },
  { id: 'f-witch-murmuration', name: 'Гомон', class: 'witch', level: 1, type: 'focus', free: true, hex: true, trad: 'primal', desc: 'Шёпот крыльев. 30 фт, 1 существо, Воля, поддерж. до 1 мин: при приближении к указанному существу — 1d4 колющего/звуком.' },

  // ===== Ведьма: классовые наговоры (тратят ФП) =====
  { id: 'f-witch-patrons-puppet', name: 'Кукла покровителя', class: 'witch', level: 1, type: 'focus', hex: true, trad: 'occult', desc: '1 действ. (начинается ваш ход): покровитель управляет фамильяром — применяете Команду животному.' },
  { id: 'f-witch-phase-familiar', name: 'Сокрытие фамильяра', class: 'witch', level: 1, type: 'focus', hex: true, trad: 'occult', desc: 'Реакция: фамильяр получает урон — устойчивость 5 ко всему урону и невосприимчивость к урону за точность.' },
  { id: 'f-witch-cackle', name: 'Хохот', class: 'witch', level: 1, type: 'focus', hex: true, trad: 'occult', desc: '4 действ.: Поддержание одного из ваших заклинаний.' },

  // ===== Ведьма: наговоры простых уроков =====
  { id: 'f-witch-needle-of-vengeance', name: 'Игла мести', class: 'witch', level: 1, type: 'focus', hex: true, trad: 'occult', desc: 'Урок об отмщении. 30 фт, 1 враг, Воля, поддерж. до 1 мин: 2 ментального урона каждый раз, когда цель враждебна выбранному существу.' },
  { id: 'f-witch-life-boost', name: 'Прилив здоровья', class: 'witch', level: 1, type: 'focus', hex: true, trad: 'occult', desc: 'Урок о жизни. 30 фт, 1 существо, 4 раунда: быстрое исцеление 2 (+2 за каждое повышение).' },
  { id: 'f-witch-blood-ward', name: 'Кровавый оберег', class: 'witch', level: 1, type: 'focus', hex: true, trad: 'occult', desc: 'Урок о защите. 30 фт, 1 существо, поддерж. до 1 мин: +1 к испытаниям и КБ против существ выбранного дескриптора.' },
  { id: 'f-witch-veil-of-dreams', name: 'Сонная поволока', class: 'witch', level: 1, type: 'focus', hex: true, trad: 'occult', desc: 'Урок о снах. 30 фт, 1 существо, Воля, поддерж. до 1 мин: успех — −1 к атакам/Вниманию/Воле (−2 против «сна»); провал — ещё и чистая проверка на «концентрацию».' },
  { id: 'f-witch-elemental-betrayal', name: 'Вероломная стихия', class: 'witch', level: 1, type: 'focus', hex: true, trad: 'varies', desc: 'Урок о стихиях. 30 фт, 1 существо, поддерж. до 1 мин: уязвимость 2 к выбранной стихии (воздух/земля/металл/огонь/вода/дерево).' },

  // ===== Ведьма: наговоры улучшенных уроков =====
  { id: 'f-witch-blood-in-the-water', name: 'Кровь на воде', class: 'witch', level: 3, type: 'focus', hex: true, trad: 'primal', desc: 'Урок акулы. 30 фт, 1 существо, Реакция, поддерж. до 1 мин: 2d6 урона духом; вода становится пересечённой местностью.' },
  { id: 'f-witch-censure-falsehoods', name: 'Осуждение лжи', class: 'witch', level: 3, type: 'focus', hex: true, trad: 'occult', desc: 'Урок обетов. 30 фт, 1 существо, Стойкость: тошнота; при провале помехи при речи/Сотворении.' },
  { id: 'f-witch-return-the-favor', name: 'Вернуть должок', class: 'witch', level: 3, type: 'focus', hex: true, trad: 'occult', desc: 'Урок об одолжениях. Реакция (5): союзник помог ответным действием — он получает 12 временных ПЗ на 1 мин (+4 за повышение).' },
  { id: 'f-witch-deceivers-cloak', name: 'Плащ обманщика', class: 'witch', level: 3, type: 'focus', hex: true, trad: 'occult', desc: 'Урок об озорстве. 2 действ., 1 час: облик другого существа (как иллюзорный облик 3 круга).' },
  { id: 'f-witch-personal-blizzard', name: 'Личная вьюга', class: 'witch', level: 3, type: 'focus', hex: true, trad: 'primal', desc: 'Урок о стуже. 30 фт, 1 существо, Стойкость, поддерж. до 1 мин: урон холодом и продолжительный урон холодом; плохая видимость.' },
  { id: 'f-witch-malicious-shadow', name: 'Злобная тень', class: 'witch', level: 3, type: 'focus', hex: true, trad: 'occult', desc: 'Урок о тенях. 30 фт, 1 существо, КБ, поддерж. до 1 мин: Удар тени 1d10 + мод. заклинательной характеристики (дробящий/колющий/режущий).' },
  { id: 'f-witch-unravel-knowledge', name: 'Распутывание знаний', class: 'witch', level: 3, type: 'focus', hex: true, trad: 'occult', desc: 'Урок памяти. 30 фт, 1 существо, Воля, поддерж. до 1 мин: при использовании выбранной способности — 3d8 ментального урона.' },
  { id: 'f-witch-mycological-malady', name: 'Грибная хворь', class: 'witch', level: 3, type: 'focus', hex: true, trad: 'primal', desc: 'Урок разложения. Касание, 1 существо, Стойкость, поддерж. до 1 мин: заражение Спорами пустотного шляпника (слабость/замедление/ошеломление).' },
  { id: 'f-witch-sheltering-wings', name: 'Укрывающие крылья', class: 'witch', level: 3, type: 'focus', hex: true, trad: 'primal', desc: 'Урок стаи. Реакция (5): союзник в 15 фт двигается — фамильяр летит к нему и дарует укрытие.' },

  // ===== Ведьма: наговоры высших уроков =====
  { id: 'f-witch-restorative-moment', name: 'Моментальное восстановление', class: 'witch', level: 5, type: 'focus', hex: true, trad: 'occult', desc: 'Урок о возрождении. 30 фт, 1 существо: снижает истощение/обречённость на 1 и даёт испытание против недуга.' },
  { id: 'f-witch-over-the-coals', name: 'Ответить за слова', class: 'witch', level: 5, type: 'focus', hex: true, trad: 'occult', desc: 'Урок о сделках. 120 фт, 1 существо, Воля: требование; при отказе — продолжительный урон пустотой и состояния.' },
  { id: 'f-witch-curse-of-death', name: 'Проклятие смерти', class: 'witch', level: 5, type: 'focus', hex: true, trad: 'occult', desc: 'Урок о смерти. 30 фт, 1 существо, Стойкость, поддерж. до 1 мин: проклятие смерти (урон пустотой по стадиям, на 4-й — смерть).' },

  // ===== Ведьма: прочее =====
  { id: 'f-witch-manifest-will', name: 'Проявление воли', class: 'witch', level: 1, type: 'focus', hex: true, trad: 'varies', desc: 'Война бессмертных. Эманация 10 фт, Реакция, поддерж. до 1 мин: эффект зависит от традиции покровителя (уязвимость/временные ПЗ/укрытие/штраф скоростей).' },

  // ===== Волшебник (школы, примеры) =====
  { id: 'f-wizard-force-bolt', name: 'Сгусток силы', class: 'wizard', level: 1, type: 'focus', trad: 'arcane', desc: 'Школа боевой магии: урон силой.' },
  { id: 'f-wizard-protective-wards', name: 'Защитный оберег', class: 'wizard', level: 1, type: 'focus', trad: 'arcane', desc: 'Школа арс грамматика: +КБ.' },
  { id: 'f-wizard-hand-apprentice', name: 'Рука-помощник', class: 'wizard', level: 1, type: 'focus', trad: 'arcane', desc: 'Школа единой теории: атака оружием.' },
  { id: 'f-wizard-charming-push', name: 'Чарующее отторжение', class: 'wizard', level: 1, type: 'focus', trad: 'arcane', desc: 'Школа ментализма: толчок.' },
  { id: 'f-wizard-earthworks', name: 'Земляные преграды', class: 'wizard', level: 1, type: 'focus', trad: 'arcane', desc: 'Школа прикладного волшебства.' },

  // ===== Поборник =====
  { id: 'f-champ-lay-on-hands', name: 'Возложение рук', class: 'champion', level: 1, type: 'focus', trad: 'divine', desc: 'Лечение касанием.' },
  { id: 'f-champ-shields-spirit', name: 'Духовный щит', class: 'champion', level: 1, type: 'focus', trad: 'divine', desc: 'Аура защиты.' },
  { id: 'f-champ-touch-void', name: 'Касание пустоты', class: 'champion', level: 1, type: 'focus', trad: 'divine', desc: 'Урон пустотой.' },

  // ===== Оракул (заклинания откровения, примеры по тайнам) =====
  { id: 'f-oracle-weapon-trance', name: 'Оружейный транс', class: 'oracle', level: 1, type: 'focus', trad: 'divine', desc: 'Тайна Битвы.' },
  { id: 'f-oracle-tempest-touch', name: 'Касание бури', class: 'oracle', level: 1, type: 'focus', trad: 'divine', desc: 'Тайна Бури.' },
  { id: 'f-oracle-life-link', name: 'Единая жизнь', class: 'oracle', level: 1, type: 'focus', trad: 'divine', desc: 'Тайна Жизни.' },
  { id: 'f-oracle-spray-stars', name: 'Звёздная россыпь', class: 'oracle', level: 1, type: 'focus', trad: 'divine', desc: 'Тайна Космоса.' },
  { id: 'f-oracle-soul-siphon', name: 'Вытягивание души', class: 'oracle', level: 1, type: 'focus', trad: 'divine', desc: 'Тайна Костей.' },
  { id: 'f-oracle-incendiary-aura', name: 'Воспламеняющая аура', class: 'oracle', level: 1, type: 'focus', trad: 'divine', desc: 'Тайна Пламени.' },
  { id: 'f-oracle-ancestral-touch', name: 'Прикосновение предков', class: 'oracle', level: 1, type: 'focus', trad: 'divine', desc: 'Тайна Предков.' },
  { id: 'f-oracle-brain-drain', name: 'Выжимка разума', class: 'oracle', level: 1, type: 'focus', trad: 'divine', desc: 'Тайна Премудрости.' },
  { id: 'f-oracle-ulcerous-canker', name: 'Язвенный нарыв', class: 'oracle', level: 1, type: 'focus', trad: 'divine', desc: 'Тайна Увядания.' },
  { id: 'f-oracle-ashen-wind', name: 'Пепельный ветер', class: 'oracle', level: 1, type: 'focus', trad: 'divine', desc: 'Тайна Пепла.' },

  // ===== Чародей (заклинания наследия, примеры) =====
  { id: 'f-sorc-angelic-halo', name: 'Ангельское сияние', class: 'sorcerer', level: 1, type: 'focus', trad: 'divine', desc: 'Ангельское наследие.' },
  { id: 'f-sorc-diabolic-edict', name: 'Дьявольский эдикт', class: 'sorcerer', level: 1, type: 'focus', trad: 'divine', desc: 'Дьявольское наследие.' },
  { id: 'f-sorc-jealous-hex', name: 'Завистливый наговор', class: 'sorcerer', level: 1, type: 'focus', trad: 'occult', desc: 'Наследие карги.' },
  { id: 'f-sorc-undeaths-blessing', name: 'Мертвенное благословение', class: 'sorcerer', level: 1, type: 'focus', trad: 'divine', desc: 'Загробное наследие.' },
  { id: 'f-sorc-ancestral-memories', name: 'Память предков', class: 'sorcerer', level: 1, type: 'focus', trad: 'arcane', desc: 'Наследие древнего рода.' },
  { id: 'f-sorc-tentacular-limbs', name: 'Руки-щупальца', class: 'sorcerer', level: 1, type: 'focus', trad: 'occult', desc: 'Противоестественное наследие.' },
  { id: 'f-sorc-faerie-dust', name: 'Фейская пыльца', class: 'sorcerer', level: 1, type: 'focus', trad: 'primal', desc: 'Наследие фей.' },
  { id: 'f-sorc-elemental-toss', name: 'Стихийный бросок', class: 'sorcerer', level: 1, type: 'focus', trad: 'primal', desc: 'Стихийное наследие.' },
  { id: 'f-sorc-gluttons-jaws', name: 'Челюсти чревоугодника', class: 'sorcerer', level: 1, type: 'focus', trad: 'divine', desc: 'Демоническое наследие.' },
  { id: 'f-sorc-flurry-claws', name: 'Раздирающие когти', class: 'sorcerer', level: 1, type: 'focus', trad: 'varies', desc: 'Драконье наследие.' },

  // ===== Анимист (заклинания сосуда / фокусы сущностей, примеры) =====
  { id: 'f-anim-river-carving', name: 'Река, рассекающая горы', class: 'animist', level: 1, type: 'focus', trad: 'divine', desc: 'Авангард ревущих вод.' },
  { id: 'f-anim-darkened-forest', name: 'Форма тёмного леса', class: 'animist', level: 1, type: 'focus', trad: 'divine', desc: 'Крадущийся в тёмных ветвях.' },
  { id: 'f-anim-nymph-grace', name: 'Грация нимфы', class: 'animist', level: 1, type: 'focus', trad: 'divine', desc: 'Монарх двора фей.' },
  { id: 'f-anim-embodiment-battle', name: 'Воплощение битвы', class: 'animist', level: 1, type: 'focus', trad: 'divine', desc: 'Очевидец древних сражений.' },
  { id: 'f-anim-earths-bile', name: 'Желчь земли', class: 'animist', level: 1, type: 'focus', trad: 'divine', desc: 'Распорядитель камня и огня.' },
  { id: 'f-anim-traveling-workshop', name: 'Походная мастерская', class: 'animist', level: 1, type: 'focus', trad: 'divine', desc: 'Ремесленник глубин.' },
  { id: 'f-anim-discomfiting-whisper', name: 'Тревожащий шёпот', class: 'animist', level: 1, type: 'focus', trad: 'divine', desc: 'Самозванец в потаённых местах.' },
  { id: 'f-anim-devouring-dark', name: 'Форма всепожирающей тьмы', class: 'animist', level: 1, type: 'focus', trad: 'divine', desc: 'Таящийся во всепожирающей тьме.' },
  { id: 'f-anim-trickster-mirrors', name: 'Зеркала трикстера', class: 'animist', level: 1, type: 'focus', trad: 'divine', desc: 'Упивающийся забытой радостью.' },
  { id: 'f-anim-garden-healing', name: 'Сад исцеления', class: 'animist', level: 1, type: 'focus', trad: 'divine', desc: 'Хранитель рощ и садов.' },
  { id: 'f-anim-store-time', name: 'Запасти время', class: 'animist', level: 1, type: 'focus', trad: 'divine', desc: 'Эхо утраченных моментов.' },

  // ===== Призыватель (заклинания связки) =====
  { id: 'f-sum-evolution-surge', name: 'Всплеск эволюции', class: 'summoner', level: 1, type: 'focus', trad: 'varies', desc: 'Временная эволюция эйдолона.' },
  { id: 'f-sum-boost-eidolon', name: 'Усилить эйдолона', class: 'summoner', level: 1, type: 'focus', trad: 'varies', desc: 'Фокус связки: +урон эйдолона.' },
  { id: 'f-sum-reinforce-eidolon', name: 'Укрепить эйдолона', class: 'summoner', level: 1, type: 'focus', trad: 'varies', desc: 'Фокус связки: +КБ эйдолона.' }
];
