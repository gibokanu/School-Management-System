import {
  CREST_SYMBOLISM,
  OLD_BOYS_CHAPTERS,
  SCHOOL_HOUSES,
  SCHOOL_PROFILE,
  SCHOOL_SONG,
  SCHOOL_TIMELINE,
} from '@ssms/shared';

export function SchoolProfilePage() {
  return (
    <>
      <section className="panel school-hero">
        <img
          className="school-hero__photo"
          src="/images/campus-main.jpg"
          alt="Methodist Boys' High School main building at Kissy Mess Mess, Freetown"
        />
        <div className="school-hero__body">
          <img className="school-hero__crest" src="/images/crest.png" alt="MBHS school crest" />
          <div>
            <p className="eyebrow">Our School</p>
            <h2>{SCHOOL_PROFILE.name}</h2>
            <p>
              {SCHOOL_PROFILE.addressLine} &middot; {SCHOOL_PROFILE.postalAddress}
            </p>
            <p className="school-hero__motto">
              {SCHOOL_PROFILE.motto} &mdash; &ldquo;{SCHOOL_PROFILE.mottoMeaning}&rdquo;
            </p>
            <p>
              Founded 6 April 1874 (formerly {SCHOOL_PROFILE.formerName}) by{' '}
              {SCHOOL_PROFILE.founder}, with {SCHOOL_PROFILE.firstPrincipal} as first Principal.
            </p>
            <p>{SCHOOL_PROFILE.sections.join('  ·  ')}</p>
          </div>
          <img
            className="school-hero__anniversary"
            src="/images/anniversary-150.jpg"
            alt="150th anniversary emblem, 1874 to 2024"
          />
        </div>
      </section>

      <section className="panel">
        <p className="eyebrow">History</p>
        <h2>From Falconbridge Battery to Kissy Mess Mess</h2>
        <p>
          The Methodist Boys&rsquo; High School was founded by the Wesleyan Mission superintendent,
          the Reverend Benjamin Tregaskis, who declared: &ldquo;The people of Sierra Leone must be
          educated. They are desirous to have education and must have it at any cost.&rdquo; The
          school opened at 7:00am on Monday 6 April 1874 with eight foundation pupils, under the
          Principalship of the Reverend Joseph Claudius May. It has changed locations over the
          years, most memorably from Soldier Street to its present home at Kissy Mess Mess in
          1960. Past pupils, commonly called &ldquo;Old Boys&rdquo;, now hold key positions in
          medicine, law, the civil service, the military, commerce, politics, education,
          information technology, applied sciences, music, performing arts and pastoral work in
          Sierra Leone and across the diaspora.
        </p>
        <dl className="school-timeline">
          {SCHOOL_TIMELINE.map((entry) => (
            <div key={entry.year}>
              <dt>{entry.year}</dt>
              <dd>{entry.event}</dd>
            </div>
          ))}
        </dl>
        <figure className="school-photo">
          <img
            src="/images/historic-pupils.jpg"
            alt="Historic photograph of pupils of the Wesleyan High School, Sierra Leone"
          />
          <figcaption>Pupils of the Wesleyan High School, Sierra Leone (historic photograph).</figcaption>
        </figure>
      </section>

      <section className="panel">
        <p className="eyebrow">The Crest</p>
        <h2>What the symbols mean</h2>
        <div className="school-crest">
          <img src="/images/crest.png" alt="The MBHS crest: lion, eagle, palm tree, founder's II sign, cross and motto scroll" />
          <dl className="compact-list">
            {CREST_SYMBOLISM.map((item) => (
              <div key={item.symbol}>
                <dt>{item.symbol}</dt>
                <dd>{item.meaning}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="panel">
        <p className="eyebrow">Houses</p>
        <h2>Swindale, Valcacell, Alpha and Miezal</h2>
        <p>Every boy belongs to one of the four school houses:</p>
        <div className="responsive-records">
          {SCHOOL_HOUSES.map((house) => (
            <article className="record-card" key={house.name}>
              <h3>
                <span
                  className="house-chip"
                  style={{ backgroundColor: house.hex }}
                  aria-hidden="true"
                />
                {house.name} House ({house.color})
              </h3>
              <p>&ldquo;{house.motto}&rdquo;</p>
            </article>
          ))}
        </div>
      </section>

      <section className="panel">
        <p className="eyebrow">Uniform &amp; Band</p>
        <h2>Traditions of the school</h2>
        <dl className="compact-list">
          <div>
            <dt>School uniform</dt>
            <dd>Blazer, white shirt, black trousers, black shoes and striped school tie.</dd>
          </div>
          <div>
            <dt>Marching band</dt>
            <dd>
              MBHS was the first school in Freetown to have a marching band, debuting in 1885
              during the school&rsquo;s thanksgiving celebrations. The band is traditionally made
              up of both past and present pupils.
            </dd>
          </div>
          <div>
            <dt>Sister school</dt>
            <dd>
              The Methodist Girls&rsquo; High School, established 1 January 1880 by James Taylor
              under the auspices of the Wesleyan Society.
            </dd>
          </div>
        </dl>
      </section>

      <section className="panel">
        <p className="eyebrow">School Song</p>
        <h2>Laboramus Exspectantes</h2>
        <div className="school-verses">
          {SCHOOL_SONG.map((verse) => (
            <div className="school-verse" key={verse.title}>
              <h3>{verse.title}</h3>
              {verse.lines.map((line, index) => (
                <p key={`${verse.title}-${index}`}>{line}</p>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <p className="eyebrow">Old Boys</p>
        <h2>Old Boys&rsquo; associations around the world</h2>
        <p>
          The MBHS Global Network Initiative brings together the school administration, board of
          governors, alumni associations worldwide, the Sierra Leone Ministry of Education and the
          Sierra Leone Methodist Church Conference to rebuild the school in a structured and
          visionary manner. The Old Boys have funded major projects at Kissy Mess Mess, including
          new instruments for the school band and the 18-classroom Matthew Dingie Building unveiled
          on 6 September 2024, which returned the school to a single-shift system.
        </p>
        <div className="responsive-records">
          {OLD_BOYS_CHAPTERS.map((chapter) => (
            <article className="record-card" key={chapter.name}>
              <h3>
                <a href={chapter.url} target="_blank" rel="noreferrer">
                  {chapter.name}
                </a>
              </h3>
              <p>{chapter.location}</p>
              <p>{chapter.note}</p>
            </article>
          ))}
        </div>
        <figure className="school-photo">
          <img
            src="/images/dingie-building.jpg"
            alt="Dedication of the Matthew Dingie Building, the 18-classroom block opened by the Old Boys in September 2024"
          />
          <figcaption>
            Dedication of the Matthew Dingie Building &mdash; the 18-classroom block handed over by
            the Old Boys on 6 September 2024 for the school&rsquo;s 150th anniversary.
          </figcaption>
        </figure>
      </section>

      <section className="panel">
        <p className="eyebrow">Contact</p>
        <h2>School office</h2>
        <dl className="compact-list">
          <div>
            <dt>Address</dt>
            <dd>
              {SCHOOL_PROFILE.name}, {SCHOOL_PROFILE.addressLine}
            </dd>
          </div>
          <div>
            <dt>Postal address</dt>
            <dd>{SCHOOL_PROFILE.postalAddress}</dd>
          </div>
          <div>
            <dt>Phone</dt>
            <dd>{SCHOOL_PROFILE.officePhone}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>
              <a href={`mailto:${SCHOOL_PROFILE.email}`}>{SCHOOL_PROFILE.email}</a>
            </dd>
          </div>
          <div>
            <dt>Office hours</dt>
            <dd>{SCHOOL_PROFILE.officeHours}</dd>
          </div>
        </dl>
      </section>
    </>
  );
}
